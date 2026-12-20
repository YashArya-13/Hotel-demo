import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import { CONTACT_INFO, getOfficialWhatsappDigits } from "../src/config/contactConfig.js";

const OFFICIAL_BUSINESS_NAME = CONTACT_INFO.businessName;
const OFFICIAL_EMAIL = CONTACT_INFO.email;
const OFFICIAL_WHATSAPP_DIGITS = CONTACT_INFO.whatsappDigits;
const OFFICIAL_ADDRESS_FULL =
  "Devi Mandir Road, Bailpokhra, Ramnagar, Nainital, Uttarakhand 263140";

export const ENQUIRY_TYPES = [
  "Room/Family Stay",
  "Swimming Pool",
  "Birthday Celebration",
  "Kitty Party",
  "Party Hall",
  "Conference Hall",
  "Other",
];

export const SERVICE_BY_ENQUIRY_TYPE = {
  "Swimming Pool": "swimming_pool",
  "Birthday Celebration": "birthday",
  "Kitty Party": "kitty_party",
  "Party Hall": "party_room",
  "Conference Hall": "conference",
};

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_ENQUIRIES_PER_IP = 8;
const rateBucket = new Map();
const idempotencyMemoryCache = new Map();

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const hits = (rateBucket.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (hits.length >= MAX_ENQUIRIES_PER_IP) return false;
  hits.push(now);
  rateBucket.set(ip, hits);
  return true;
}

function isOriginAllowed(req) {
  const origin = req.headers.origin || "";
  const referer = req.headers.referer || "";
  let candidate = origin;
  if (!candidate && referer) {
    try {
      candidate = new URL(referer).origin;
    } catch {
      candidate = "";
    }
  }
  if (!candidate) return true;

  const allowed = new Set(
    String(process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  );
  if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.NODE_ENV !== "production" || allowed.size === 0) {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(candidate)) return true;
    if (allowed.size === 0) return true;
  }
  return allowed.has(candidate.replace(/\/+$/, ""));
}

function getIndiaTodayStr() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function normalizeEnquiryPhone(rawPhone) {
  const cleaned = String(rawPhone || "").trim();
  if (!cleaned) return "";
  let digits = cleaned.replace(/\D/g, "");
  if (digits.startsWith("00") && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return "";
  return digits;
}

export function sanitizeText(raw, maxLen = 1500) {
  return String(raw || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isIsoDateStr(val) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(val || "").trim());
}

export function validateEnquiryPayload(payload, todayIso = getIndiaTodayStr()) {
  if (!payload || typeof payload !== "object") {
    return { valid: false, error: "Invalid enquiry payload." };
  }

  const guestName = sanitizeText(payload.guest_name, 120);
  if (guestName.length < 2) {
    return { valid: false, error: "Please enter your full name (at least 2 characters)." };
  }

  const normalizedPhone = normalizeEnquiryPhone(payload.phone);
  if (!normalizedPhone) {
    return {
      valid: false,
      error: "Please enter a valid 10 to 15 digit Mobile or WhatsApp number.",
    };
  }

  const guestEmail = String(payload.guest_email || "").trim().toLowerCase();
  if (guestEmail && (guestEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(guestEmail))) {
    return {
      valid: false,
      error: "Please enter a valid email address or leave the optional email field blank.",
    };
  }

  const rawType = String(payload.enquiry_type || "").trim();
  const enquiryType = rawType || "Room/Family Stay";
  if (!ENQUIRY_TYPES.includes(enquiryType)) {
    return { valid: false, error: "Please select a valid enquiry type." };
  }

  const rawGuests = payload.guests;
  const guests =
    rawGuests === undefined || rawGuests === null || rawGuests === ""
      ? 2
      : Number(rawGuests);
  const maxGuests = enquiryType === "Room/Family Stay" ? 12 : 50;
  if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) {
    return {
      valid: false,
      error: `Guest count must be between 1 and ${maxGuests} for ${enquiryType}.`,
    };
  }

  let checkIn = null;
  let checkOut = null;
  let eventDate = null;

  if (enquiryType === "Room/Family Stay") {
    checkIn = String(payload.check_in || "").trim();
    checkOut = String(payload.check_out || "").trim();
    if (!isIsoDateStr(checkIn) || checkIn < todayIso) {
      return { valid: false, error: "Please select a check-in date today or later." };
    }
    if (!isIsoDateStr(checkOut) || checkOut <= checkIn) {
      return { valid: false, error: "Check-out date must be after the check-in date." };
    }
    const nights = Math.round(
      (new Date(`${checkOut}T00:00:00Z`) - new Date(`${checkIn}T00:00:00Z`)) / 86400000
    );
    if (nights < 1 || nights > 90) {
      return { valid: false, error: "Stay duration must be between 1 and 90 nights." };
    }
  } else {
    eventDate = String(payload.event_date || "").trim();
    if (!isIsoDateStr(eventDate) || eventDate < todayIso) {
      return { valid: false, error: "Please select a preferred date today or later." };
    }
  }

  const roomTypeIdRaw = payload.room_type_id ? Number(payload.room_type_id) : null;
  const roomTypeId =
    enquiryType === "Room/Family Stay" && Number.isInteger(roomTypeIdRaw) && roomTypeIdRaw > 0
      ? roomTypeIdRaw
      : null;

  const additionalRequirements = sanitizeText(payload.additional_requirements, 1500);
  const serviceId = SERVICE_BY_ENQUIRY_TYPE[enquiryType] || null;

  return {
    valid: true,
    data: {
      guest_name: guestName,
      phone: normalizedPhone,
      guest_email: guestEmail,
      enquiry_type: enquiryType,
      room_type_id: roomTypeId,
      room_type_name: sanitizeText(payload.room_type_name, 120),
      service_id: serviceId,
      check_in: checkIn,
      check_out: checkOut,
      event_date: eventDate,
      guests,
      additional_requirements: additionalRequirements,
      source_path: sanitizeText(payload.source_path || "/reserve", 120) || "/reserve",
      idempotency_key: sanitizeText(payload.idempotency_key, 120),
    },
  };
}

export function formatEnquiryDatesSummary(enq) {
  if (enq.enquiry_type === "Room/Family Stay" && enq.check_in && enq.check_out) {
    return `${enq.check_in} to ${enq.check_out}`;
  }
  return enq.event_date || "Flexible / To be confirmed";
}

export function buildOwnerEnquiryEmail(enq) {
  const dateSummary = formatEnquiryDatesSummary(enq);
  const subject = `New Booking Enquiry (${enq.enquiry_type}) - ${enq.reference}`;

  const textBody = [
    `New Quick Booking Enquiry — ${OFFICIAL_BUSINESS_NAME}`,
    ``,
    `Enquiry Reference: ${enq.reference}`,
    `Status: ${enq.status}`,
    `Enquiry Type: ${enq.enquiry_type}`,
    enq.room_type_name ? `Preferred Room / Package: ${enq.room_type_name}` : null,
    `Guest Name: ${enq.guest_name}`,
    `Mobile / WhatsApp: +${enq.phone}`,
    enq.guest_email ? `Guest Email: ${enq.guest_email}` : null,
    enq.enquiry_type === "Room/Family Stay"
      ? `Check-In: ${enq.check_in}\nCheck-Out: ${enq.check_out}`
      : `Preferred Date: ${dateSummary}`,
    `Guests: ${enq.guests}`,
    `Additional Requirements: ${enq.additional_requirements || "None provided"}`,
    `Submitted At (IST): ${new Date(enq.created_at || Date.now()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
    ``,
    `Quick Reply via WhatsApp: https://wa.me/${enq.phone}`,
    ``,
    `${OFFICIAL_BUSINESS_NAME} · ${OFFICIAL_ADDRESS_FULL}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#faf8f3;font-family:Arial,Helvetica,sans-serif;color:#16211b;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #e4dfd5;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:20px 24px;background-color:#1b3b2b;color:#f6f4ee;">
        <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#d6b877;font-weight:bold;">${escapeHtml(OFFICIAL_BUSINESS_NAME)} · Direct Desk</div>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;color:#ffffff;">New Booking Enquiry</h1>
        <div style="margin-top:4px;font-size:13px;color:#dfe7e1;">Ref: ${escapeHtml(enq.reference)} · ${escapeHtml(enq.enquiry_type)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:22px 24px;font-size:14px;line-height:1.6;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ece7dc;border-radius:6px;background-color:#faf8f3;">
          <tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Guest Name:</strong> ${escapeHtml(enq.guest_name)}</td></tr>
          <tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Mobile / WhatsApp:</strong> +${escapeHtml(enq.phone)}</td></tr>
          ${
            enq.guest_email
              ? `<tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Guest Email:</strong> ${escapeHtml(enq.guest_email)}</td></tr>`
              : ""
          }
          <tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Enquiry Type:</strong> ${escapeHtml(enq.enquiry_type)}</td></tr>
          ${
            enq.room_type_name
              ? `<tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Preferred Room:</strong> ${escapeHtml(enq.room_type_name)}</td></tr>`
              : ""
          }
          <tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Dates:</strong> ${escapeHtml(dateSummary)}</td></tr>
          <tr><td style="padding:9px 14px;border-bottom:1px solid #ece7dc;"><strong>Guests:</strong> ${escapeHtml(String(enq.guests))}</td></tr>
          <tr><td style="padding:9px 14px;"><strong>Additional Requirements:</strong> ${escapeHtml(enq.additional_requirements || "None provided")}</td></tr>
        </table>
        <div style="margin-top:18px;">
          <a href="https://wa.me/${encodeURIComponent(enq.phone)}" style="display:inline-block;padding:10px 18px;background-color:#1b3b2b;color:#ffffff;text-decoration:none;border-radius:6px;font-size:13px;font-weight:bold;">Reply to Guest on WhatsApp</a>
        </div>
        <p style="margin:18px 0 0;font-size:12px;color:#525e57;">
          You can convert this enquiry into a confirmed reservation &amp; invoice inside the Admin Portal under the Enquiries tab.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, textBody, htmlBody };
}

export function buildManualWhatsappFallbackUrl(enq, ownerDigits = OFFICIAL_WHATSAPP_DIGITS) {
  const cleanOwner = String(ownerDigits || OFFICIAL_WHATSAPP_DIGITS).replace(/\D/g, "") || OFFICIAL_WHATSAPP_DIGITS;
  const dateSummary = formatEnquiryDatesSummary(enq);
  const lines = [
    `*NEW BOOKING ENQUIRY — ${OFFICIAL_BUSINESS_NAME}*`,
    `Ref: ${enq.reference}`,
    `Type: ${enq.enquiry_type}`,
    enq.room_type_name ? `Preferred Room: ${enq.room_type_name}` : null,
    `Guest: ${enq.guest_name}`,
    `Phone: +${enq.phone}`,
    enq.enquiry_type === "Room/Family Stay"
      ? `Check-In: ${enq.check_in} | Check-Out: ${enq.check_out}`
      : `Preferred Date: ${dateSummary}`,
    `Guests: ${enq.guests}`,
    enq.additional_requirements ? `Notes: ${enq.additional_requirements}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${cleanOwner}?text=${encodeURIComponent(lines)}`;
}

async function verifyTurnstileToken(token, ip) {
  const secret = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secret) return { verified: true };
  if (!token) return { verified: false, error: "CAPTCHA verification is required." };

  const form = new URLSearchParams();
  form.append("secret", secret);
  form.append("response", token);
  if (ip && ip !== "unknown") form.append("remoteip", ip);

  const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const result = await verifyRes.json().catch(() => ({}));
  if (!result.success) {
    return { verified: false, error: "CAPTCHA verification failed. Please retry." };
  }
  return { verified: true };
}

async function sendOwnerEmailNotification({ toEmail, replyToOverride, subject, textBody, htmlBody, reference }) {
  // Option A: Gmail OAuth2
  const clientId = (process.env.GMAIL_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GMAIL_CLIENT_SECRET || "").trim();
  const refreshToken = (process.env.GMAIL_REFRESH_TOKEN || "").trim();
  const gmailUser = (process.env.GMAIL_USER || process.env.SMTP_USER || OFFICIAL_EMAIL).trim();

  if (clientId && clientSecret && refreshToken) {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error(tokenJson?.error_description || "Failed to refresh Gmail OAuth access token.");
    }

    const boundary = `=_mb_enq_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const mimeLines = [
      `From: ${OFFICIAL_BUSINESS_NAME} <${gmailUser}>`,
      `To: <${toEmail}>`,
      `Reply-To: ${replyToOverride || `${OFFICIAL_BUSINESS_NAME} <${OFFICIAL_EMAIL}>`}`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      ``,
      `--${boundary}`,
      `Content-Type: text/plain; charset="UTF-8"`,
      `Content-Transfer-Encoding: 7bit`,
      ``,
      textBody,
      ``,
      `--${boundary}`,
      `Content-Type: text/html; charset="UTF-8"`,
      `Content-Transfer-Encoding: 7bit`,
      ``,
      htmlBody,
      ``,
      `--${boundary}--`,
    ];

    const rawMime = Buffer.from(mimeLines.join("\r\n"))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const sendRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: rawMime }),
    });
    const sendJson = await sendRes.json().catch(() => ({}));
    if (!sendRes.ok || !sendJson.id) {
      throw new Error(sendJson?.error?.message || "Gmail REST API send failed.");
    }
    return { provider: "gmail_oauth_api", messageId: sendJson.id };
  }

  // Option B: Gmail SMTP
  const host = (process.env.SMTP_HOST || "").trim();
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "").trim();

  if (host && user && pass) {
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = port === 465;
    const fromEmail = host.includes("gmail.com")
      ? user
      : (process.env.FROM_EMAIL || user || OFFICIAL_EMAIL).trim();
    const replyToEmail = (replyToOverride || process.env.REPLY_TO_EMAIL || OFFICIAL_EMAIL).trim();

    let appDomain = "www.mulberrycorbetthomestay.com";
    try {
      appDomain = new URL(process.env.VITE_SITE_URL || "https://www.mulberrycorbetthomestay.com").hostname;
    } catch {
      // Keep default domain
    }

    const transporter = nodemailer.createTransport({
      name: appDomain,
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    const slug = String(reference || "enq").replace(/[^a-zA-Z0-9_-]/g, "");
    const info = await transporter.sendMail({
      from: { name: OFFICIAL_BUSINESS_NAME, address: fromEmail },
      replyTo: { name: OFFICIAL_BUSINESS_NAME, address: replyToEmail },
      to: toEmail,
      messageId: `<${slug}-${Date.now()}@${appDomain}>`,
      envelope: { from: fromEmail, to: toEmail },
      subject,
      text: textBody,
      html: htmlBody,
    });

    const accepted = Array.isArray(info?.accepted) ? info.accepted.map(String) : [];
    const rejected = Array.isArray(info?.rejected) ? info.rejected.map(String) : [];
    if (rejected.length > 0 || !accepted.some((a) => a.toLowerCase() === toEmail.toLowerCase())) {
      throw new Error(`SMTP relay did not accept recipient ${toEmail}.`);
    }

    return { provider: "gmail_smtp", messageId: info?.messageId || "" };
  }

  // Option C: Resend fallback
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  if (resendKey) {
    const fromEmail = (process.env.FROM_EMAIL || OFFICIAL_EMAIL).trim();
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `${OFFICIAL_BUSINESS_NAME} <${fromEmail}>`,
        reply_to: replyToOverride || OFFICIAL_EMAIL,
        to: [toEmail],
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || "Resend email delivery failed.");
    return { provider: "resend", messageId: data?.id || "" };
  }

  const err = new Error("Owner email notification skipped: SMTP credentials are not configured on the server.");
  err.code = "EMAIL_NOT_CONFIGURED";
  throw err;
}

async function sendOwnerWhatsappCloudNotification(enq, ownerDigits) {
  const token = (process.env.WHATSAPP_CLOUD_TOKEN || "").trim();
  const phoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();

  if (!token || !phoneId) {
    return {
      configured: false,
      sent: false,
      status: "manual_fallback",
      messageId: "",
      error: "WhatsApp Business Cloud API is not configured on the server.",
    };
  }

  const templateName = (process.env.WHATSAPP_ENQUIRY_TEMPLATE_NAME || "").trim();
  const templateLang = (process.env.WHATSAPP_TEMPLATE_LANG || "en").trim();
  const dateSummary = formatEnquiryDatesSummary(enq);

  const messagePayload = templateName
    ? {
        messaging_product: "whatsapp",
        to: ownerDigits,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLang },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: enq.reference },
                { type: "text", text: enq.guest_name },
                { type: "text", text: `+${enq.phone}` },
                { type: "text", text: enq.enquiry_type },
                { type: "text", text: dateSummary },
                { type: "text", text: String(enq.guests) },
                {
                  type: "text",
                  text: (enq.additional_requirements || "None").slice(0, 180),
                },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: ownerDigits,
        type: "text",
        text: {
          preview_url: false,
          body: [
            `New Booking Enquiry — ${OFFICIAL_BUSINESS_NAME}`,
            `Ref: ${enq.reference}`,
            `Type: ${enq.enquiry_type}${enq.room_type_name ? ` (${enq.room_type_name})` : ""}`,
            `Guest: ${enq.guest_name}`,
            `Phone: +${enq.phone}`,
            `Dates: ${dateSummary} | Guests: ${enq.guests}`,
            enq.additional_requirements ? `Notes: ${enq.additional_requirements}` : null,
          ]
            .filter(Boolean)
            .join("\n"),
        },
      };

  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messagePayload),
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    return {
      configured: true,
      sent: false,
      status: "failed",
      messageId: "",
      error:
        data?.error?.message ||
        "WhatsApp Business API rejected message (verify approved template WHATSAPP_ENQUIRY_TEMPLATE_NAME or active 24h window).",
    };
  }

  return {
    configured: true,
    sent: true,
    status: "sent",
    messageId: data?.messages?.[0]?.id || "",
    error: "",
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  if (!isOriginAllowed(req)) {
    return res.status(403).json({ error: "Origin not permitted." });
  }

  const clientIp = getClientIp(req);
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: "Too many enquiries submitted from this connection. Please try again in a few minutes.",
    });
  }

  const body = req.body || {};

  // Honeypot anti-spam trap
  if (String(body.website || "").trim().length > 0) {
    return res.status(400).json({ error: "Spam check triggered." });
  }

  const captcha = await verifyTurnstileToken(body.turnstileToken, clientIp);
  if (!captcha.verified) {
    return res.status(400).json({ error: captcha.error || "CAPTCHA verification failed." });
  }

  const validation = validateEnquiryPayload(body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({
      error: "Server database configuration missing (SUPABASE_SERVICE_ROLE_KEY required on Vercel).",
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const clean = validation.data;
  const dedupeKey =
    clean.idempotency_key ||
    crypto
      .createHash("sha256")
      .update(
        `${clean.phone}|${clean.enquiry_type}|${clean.check_in || ""}|${clean.check_out || ""}|${clean.event_date || ""}`
      )
      .digest("hex")
      .slice(0, 32);

  const now = Date.now();
  const cachedHit = idempotencyMemoryCache.get(dedupeKey);
  if (cachedHit && now - cachedHit.ts < 90_000) {
    return res.status(409).json({
      error: `We already received your enquiry (${cachedHit.reference}). Our team will contact you shortly.`,
      duplicateReference: cachedHit.reference,
    });
  }

  // Database-level recent duplicate guard (same guest phone + type + dates within last 3 minutes)
  const threeMinutesAgoIso = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  let dupQuery = supabaseAdmin
    .from("enquiries")
    .select("id, reference")
    .eq("phone", clean.phone)
    .eq("enquiry_type", clean.enquiry_type)
    .gte("created_at", threeMinutesAgoIso)
    .limit(1);

  if (clean.check_in) dupQuery = dupQuery.eq("check_in", clean.check_in);
  if (clean.check_out) dupQuery = dupQuery.eq("check_out", clean.check_out);
  if (clean.event_date) dupQuery = dupQuery.eq("event_date", clean.event_date);

  const { data: existingDup } = await dupQuery;
  if (Array.isArray(existingDup) && existingDup.length > 0) {
    return res.status(409).json({
      error: `An identical enquiry (${existingDup[0].reference}) was just submitted. No duplicate created.`,
      duplicateReference: existingDup[0].reference,
    });
  }

  // Resolve authoritative room type name from DB if room_type_id was supplied
  let resolvedRoomName = clean.room_type_name;
  if (clean.room_type_id) {
    const { data: roomRow } = await supabaseAdmin
      .from("room_types")
      .select("name")
      .eq("id", clean.room_type_id)
      .maybeSingle();
    if (roomRow?.name) resolvedRoomName = roomRow.name;
  }

  const todayCompact = getIndiaTodayStr().replace(/-/g, "");
  const randSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const reference = `ENQ-${todayCompact}-${randSuffix}`;

  const baseInsertPayload = {
    reference,
    guest_name: clean.guest_name,
    phone: clean.phone,
    enquiry_type: clean.enquiry_type,
    room_type_id: clean.room_type_id,
    room_type_name: resolvedRoomName || "",
    service_id: clean.service_id,
    check_in: clean.check_in,
    check_out: clean.check_out,
    event_date: clean.event_date,
    guests: clean.guests,
    additional_requirements: clean.additional_requirements,
    source_path: clean.source_path,
    status: "Pending",
    email_notification_status: "pending",
    whatsapp_notification_status: "pending",
    idempotency_key: clean.idempotency_key || dedupeKey,
  };

  let insertedEnq = null;
  let insertErr = null;

  ({ data: insertedEnq, error: insertErr } = await supabaseAdmin
    .from("enquiries")
    .insert({ ...baseInsertPayload, guest_email: clean.guest_email || "" })
    .select("*")
    .single());

  // Graceful fallback if DB schema has not yet added the optional guest_email column
  if (insertErr && /guest_email/i.test(insertErr.message || "")) {
    const combinedNotes = [
      clean.guest_email ? `Guest Email: ${clean.guest_email}` : "",
      clean.additional_requirements,
    ]
      .filter(Boolean)
      .join(" | ");

    ({ data: insertedEnq, error: insertErr } = await supabaseAdmin
      .from("enquiries")
      .insert({ ...baseInsertPayload, additional_requirements: combinedNotes.slice(0, 1500) })
      .select("*")
      .single());
  }

  if (insertErr || !insertedEnq) {
    if (insertErr?.code === "23505") {
      return res.status(409).json({
        error: "This enquiry has already been submitted. Please wait before sending again.",
      });
    }
    return res.status(500).json({
      error: insertErr?.message || "Unable to save booking enquiry to database.",
    });
  }

  idempotencyMemoryCache.set(dedupeKey, { ts: now, reference: insertedEnq.reference });

  const ownerEmail = (process.env.OWNER_EMAIL || OFFICIAL_EMAIL).trim();
  const ownerWhatsapp = getOfficialWhatsappDigits();
  const enrichedEnquiryForNotification = {
    ...insertedEnq,
    guest_email: insertedEnq.guest_email || clean.guest_email || "",
  };

  const manualWhatsappUrl = buildManualWhatsappFallbackUrl(enrichedEnquiryForNotification, ownerWhatsapp);
  const { subject, textBody, htmlBody } = buildOwnerEnquiryEmail(enrichedEnquiryForNotification);

  const [emailOutcome, whatsappOutcome] = await Promise.allSettled([
    sendOwnerEmailNotification({
      toEmail: ownerEmail,
      replyToOverride: clean.guest_email || "",
      subject,
      textBody,
      htmlBody,
      reference: insertedEnq.reference,
    }),
    sendOwnerWhatsappCloudNotification(enrichedEnquiryForNotification, ownerWhatsapp),
  ]);

  const emailResult =
    emailOutcome.status === "fulfilled"
      ? {
          sent: true,
          status: "sent",
          recipient: ownerEmail,
          provider: emailOutcome.value.provider,
          messageId: emailOutcome.value.messageId || "",
          error: "",
        }
      : {
          sent: false,
          status: emailOutcome.reason?.code === "EMAIL_NOT_CONFIGURED" ? "skipped" : "failed",
          recipient: ownerEmail,
          provider: "",
          messageId: "",
          error: emailOutcome.reason?.message || "Owner email notification failed.",
        };

  const whatsappResult =
    whatsappOutcome.status === "fulfilled"
      ? whatsappOutcome.value
      : {
          configured: true,
          sent: false,
          status: "failed",
          messageId: "",
          error: whatsappOutcome.reason?.message || "WhatsApp Cloud API request failed.",
        };

  const { data: finalEnquiry } = await supabaseAdmin
    .from("enquiries")
    .update({
      email_notification_status: emailResult.status,
      email_message_id: emailResult.messageId,
      email_error: emailResult.error.slice(0, 500),
      whatsapp_notification_status: whatsappResult.status,
      whatsapp_message_id: whatsappResult.messageId,
      whatsapp_error: (whatsappResult.error || "").slice(0, 500),
    })
    .eq("id", insertedEnq.id)
    .select("*")
    .single();

  return res.status(201).json({
    ok: true,
    enquiry: finalEnquiry || insertedEnq,
    notifications: {
      email: emailResult,
      whatsapp: {
        ...whatsappResult,
        manualUrl: manualWhatsappUrl,
      },
    },
  });
}
