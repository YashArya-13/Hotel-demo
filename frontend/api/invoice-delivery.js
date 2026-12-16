import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";

const OFFICIAL_BUSINESS_NAME = "Mulberry Homestays";
const OFFICIAL_EMAIL = "mulberryhomestay33@gmail.com";
const OFFICIAL_PHONE_DISPLAY = "+91 8743037575";
const OFFICIAL_ADDRESS_FULL = "Devi Mandir Road, Bailpokhra, Ramnagar, Nainital, Uttarakhand 263140";
const SIGNED_URL_TTL_SECONDS = Math.max(
  300,
  Math.min(3600, Number(process.env.INVOICE_SIGNED_URL_TTL_SECONDS || 900))
);
const MAX_PDF_BASE64_CHARS = 3_500_000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const EMAIL_DUPLICATE_COOLDOWN_MS = 60 * 1000;

const rateBucket = new Map();
const idempotencyCache = new Map();
const recentInvoiceEmailCache = new Map();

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
  if (hits.length >= MAX_REQUESTS_PER_WINDOW) return false;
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

export function normalizeGuestPhoneWithCountryCode(rawPhone) {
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
  if (digits.length < 11 || digits.length > 15) return "";
  return digits;
}

export function formatAmountPlain(value) {
  const num = Number(value) || 0;
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function buildInvoiceEmailContent(record) {
  const invoiceNumber = record.invoice_number;
  const bookingRef = record.booking_reference || `#${record.booking_id}`;
  const paymentStatus = record.payment_status || "Pending";
  const totalFormatted = formatAmountPlain(record.grand_total);
  const paidFormatted = formatAmountPlain(record.amount_received);
  const balanceFormatted = formatAmountPlain(record.outstanding_balance);

  const subject = `Your Stay Invoice - ${OFFICIAL_BUSINESS_NAME} - ${invoiceNumber}`;

  const textBody = [
    `Dear ${record.guest_name},`,
    ``,
    `Thank you for staying with ${OFFICIAL_BUSINESS_NAME}.`,
    `Please find attached your invoice PDF (Mulberry-Invoice-${String(invoiceNumber).replace(/[^a-zA-Z0-9_-]/g, "")}.pdf) with your stay details summarized below.`,
    ``,
    `Booking Reference: ${bookingRef}`,
    `Invoice Number: ${invoiceNumber}`,
    `Room Type: ${record.room_type_name}`,
    `Check-in: ${record.check_in}`,
    `Check-out: ${record.check_out}`,
    `Grand Total: ₹${totalFormatted}`,
    `Amount Paid: ₹${paidFormatted}`,
    `Balance Due: ₹${balanceFormatted}`,
    `Payment Status: ${paymentStatus}`,
    ``,
    `If you have any questions about this billing statement, please reply directly to this email.`,
    ``,
    `Warm regards,`,
    `${OFFICIAL_BUSINESS_NAME}`,
    `${OFFICIAL_ADDRESS_FULL}`,
    `Email: ${OFFICIAL_EMAIL}`,
    `Phone / WhatsApp: ${OFFICIAL_PHONE_DISPLAY}`,
  ].join("\n");

  const escapeHtml = (str) =>
    String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 20px 12px; background-color: #fbf9f3; font-family: Arial, Helvetica, sans-serif; color: #1c2620;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d7cfc0;">
    <tr>
      <td style="background-color: #1f3327; padding: 20px 24px; border-bottom: 3px solid #b68c43;">
        <h1 style="margin: 0 0 4px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: normal; color: #fbf9f3;">
          ${OFFICIAL_BUSINESS_NAME}
        </h1>
        <p style="margin: 0; font-size: 12px; color: #e0c690;">
          ${OFFICIAL_ADDRESS_FULL}
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding: 24px; font-size: 14px; line-height: 1.6; color: #1c2620;">
        <p style="margin: 0 0 14px 0;">Dear ${escapeHtml(record.guest_name)},</p>
        <p style="margin: 0 0 18px 0;">
          Thank you for staying with ${OFFICIAL_BUSINESS_NAME}. Please find your invoice attached to this email as a PDF document.
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse; border: 1px solid #e5e0d6; font-size: 13px; margin: 0 0 18px 0;">
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; width: 42%; background-color: #faf7f0;">Booking Reference</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(bookingRef)}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Invoice Number</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(invoiceNumber)}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Room Type</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(record.room_type_name)}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Stay Dates</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(record.check_in)} to ${escapeHtml(record.check_out)}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Grand Total</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold;">₹${totalFormatted}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Amount Paid</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">₹${paidFormatted}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Balance Due</td>
            <td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold;">₹${balanceFormatted}</td>
          </tr>
          <tr>
            <td style="padding: 9px 12px; font-weight: bold; background-color: #faf7f0;">Payment Status</td>
            <td style="padding: 9px 12px;">${escapeHtml(paymentStatus)}</td>
          </tr>
        </table>
        <p style="margin: 0 0 18px 0;">
          If you need any assistance regarding this invoice or your stay, please reply directly to this email.
        </p>
        <p style="margin: 0; font-size: 13px; color: #46544a;">
          Warm regards,<br />
          <strong>${OFFICIAL_BUSINESS_NAME}</strong><br />
          ${OFFICIAL_ADDRESS_FULL}<br />
          Email: ${OFFICIAL_EMAIL} | Phone / WhatsApp: ${OFFICIAL_PHONE_DISPLAY}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, textBody, htmlBody };
}

export function buildWhatsappInvoiceMessage(record, signedPdfUrl) {
  const totalFormatted = formatAmountPlain(record.grand_total);
  const paidFormatted = formatAmountPlain(record.amount_received);
  const balanceFormatted = formatAmountPlain(record.outstanding_balance);

  return [
    `Dear ${record.guest_name},`,
    ``,
    `Greetings from ${OFFICIAL_BUSINESS_NAME}!`,
    `Please find your invoice for your recent stay.`,
    ``,
    `Invoice No: ${record.invoice_number}`,
    `Room: ${record.room_type_name}`,
    `Grand Total: ₹${totalFormatted}`,
    `Amount Paid: ₹${paidFormatted}`,
    `Balance Due: ₹${balanceFormatted}`,
    ``,
    `Download Invoice:`,
    signedPdfUrl,
    ``,
    `Thank you for choosing ${OFFICIAL_BUSINESS_NAME}.`,
  ].join("\n");
}

function getSupabaseAdminClient() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceRoleKey) {
    return null;
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function authenticateStaff(req, supabaseAdmin) {
  const authHeader = req.headers.authorization || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: "Staff authentication token is required." };
  }
  const token = match[1].trim();
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return { ok: false, status: 401, error: "Invalid or expired staff session. Please sign in again." };
  }

  const { data: profile, error: profErr } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, role, is_active")
    .eq("id", userData.user.id)
    .single();

  if (
    profErr ||
    !profile ||
    !profile.is_active ||
    !["admin", "receptionist"].includes(profile.role)
  ) {
    return {
      ok: false,
      status: 403,
      error: "Unauthorized: only active admin or receptionist staff may deliver or share invoices.",
    };
  }

  return { ok: true, user: userData.user, profile };
}

function encodeRfc2822MimeEmail({
  from,
  replyTo,
  to,
  subject,
  textBody,
  htmlBody,
  pdfBase64,
  filename,
}) {
  const mixedBoundary = `mixed_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const altBoundary = `alt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const wrappedPdf = pdfBase64.replace(/(.{76})/g, "$1\r\n");

  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Reply-To: ${replyTo}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/mixed; boundary="${mixedBoundary}"`,
    ``,
    `--${mixedBoundary}`,
    `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    ``,
    `--${altBoundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    Buffer.from(textBody, "utf8").toString("base64"),
    ``,
    `--${altBoundary}`,
    `Content-Type: text/html; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    Buffer.from(htmlBody, "utf8").toString("base64"),
    ``,
    `--${altBoundary}--`,
    ``,
    `--${mixedBoundary}`,
    `Content-Type: application/pdf; name="${filename}"`,
    `Content-Disposition: attachment; filename="${filename}"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    wrappedPdf,
    ``,
    `--${mixedBoundary}--`,
  ];

  const raw = lines.join("\r\n");
  return Buffer.from(raw, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sendViaGmailApiOAuth({ toEmail, subject, textBody, htmlBody, pdfBase64, filename }) {
  const clientId = (process.env.GMAIL_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GMAIL_CLIENT_SECRET || "").trim();
  const refreshToken = (process.env.GMAIL_REFRESH_TOKEN || "").trim();
  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const tokenParams = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: tokenParams,
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error_description || tokenJson.error || "Gmail OAuth token refresh failed.");
  }

  const senderEmail = (process.env.GMAIL_USER || process.env.FROM_EMAIL || OFFICIAL_EMAIL).trim();
  const rawMessage = encodeRfc2822MimeEmail({
    from: `"${OFFICIAL_BUSINESS_NAME}" <${senderEmail}>`,
    replyTo: OFFICIAL_EMAIL,
    to: toEmail,
    subject,
    textBody,
    htmlBody,
    pdfBase64,
    filename,
  });

  const sendRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: rawMessage }),
  });
  const sendJson = await sendRes.json().catch(() => ({}));
  if (!sendRes.ok || !sendJson.id) {
    throw new Error(sendJson?.error?.message || "Gmail API message dispatch failed.");
  }

  return {
    provider: "gmail_oauth_api",
    messageId: sendJson.id,
  };
}

async function sendViaGmailSmtp({ toEmail, subject, textBody, htmlBody, pdfBase64, filename }) {
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || "").trim();
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const rawPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "").trim();
  const pass = host.includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;
  if (!user || !pass) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;
  // For Gmail SMTP deliverability, always align From address with the authenticated SMTP account
  const authenticatedFromEmail = host.includes("gmail.com")
    ? user
    : (process.env.FROM_EMAIL || user || OFFICIAL_EMAIL).trim();
  const replyToEmail = (process.env.REPLY_TO_EMAIL || authenticatedFromEmail || OFFICIAL_EMAIL).trim();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });

  const info = await transporter.sendMail({
    from: { name: OFFICIAL_BUSINESS_NAME, address: authenticatedFromEmail },
    replyTo: { name: OFFICIAL_BUSINESS_NAME, address: replyToEmail },
    to: toEmail,
    envelope: {
      from: authenticatedFromEmail,
      to: toEmail,
    },
    subject,
    text: textBody,
    html: htmlBody,
    attachments: [
      {
        filename,
        content: Buffer.from(pdfBase64, "base64"),
        contentType: "application/pdf",
        contentDisposition: "attachment",
      },
    ],
  });

  const accepted = Array.isArray(info?.accepted) ? info.accepted.map(String) : [];
  const rejected = Array.isArray(info?.rejected) ? info.rejected.map(String) : [];
  const smtpResponse = String(info?.response || "");

  if (
    rejected.length > 0 ||
    !accepted.some((addr) => addr.toLowerCase() === toEmail.toLowerCase())
  ) {
    const rejectErr = new Error(
      `SMTP relay did not accept recipient ${toEmail}. Rejected: ${rejected.join(", ") || "unknown"} (${smtpResponse})`
    );
    rejectErr.accepted = accepted;
    rejectErr.rejected = rejected;
    rejectErr.smtpResponse = smtpResponse;
    rejectErr.messageId = info?.messageId || "";
    throw rejectErr;
  }

  return {
    provider: "gmail_smtp",
    messageId: info?.messageId || "",
    accepted,
    rejected,
    smtpResponse,
  };
}

async function sendViaResend({ toEmail, subject, textBody, htmlBody, pdfBase64, filename }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) return null;

  const fromEmail = (process.env.FROM_EMAIL || OFFICIAL_EMAIL).trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${OFFICIAL_BUSINESS_NAME} <${fromEmail}>`,
      reply_to: OFFICIAL_EMAIL,
      to: [toEmail],
      subject,
      text: textBody,
      html: htmlBody,
      attachments: [{ filename, content: pdfBase64 }],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || "Resend email delivery failed.");
  }
  return {
    provider: "resend",
    messageId: data?.id || "",
  };
}

async function sendInvoiceEmailDirect(params) {
  const oauthRes = await sendViaGmailApiOAuth(params);
  if (oauthRes) return oauthRes;

  const smtpRes = await sendViaGmailSmtp(params);
  if (smtpRes) return smtpRes;

  const resendRes = await sendViaResend(params);
  if (resendRes) return resendRes;

  const err = new Error(
    "Email credentials not configured on server. Set Gmail App Password (SMTP_USER / SMTP_PASS) or Gmail OAuth2 (GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN) in Vercel Environment Variables."
  );
  err.code = "EMAIL_NOT_CONFIGURED";
  throw err;
}

async function sendViaWhatsappCloudApi({
  normalizedPhone,
  filename,
  pdfBuffer,
  record,
}) {
  const token = (process.env.WHATSAPP_CLOUD_TOKEN || "").trim();
  const phoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  if (!token || !phoneId) {
    return { configured: false, sent: false, reason: "cloud_api_not_configured" };
  }

  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", new Blob([pdfBuffer], { type: "application/pdf" }), filename);

  const uploadRes = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const uploadJson = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploadJson.id) {
    return {
      configured: true,
      sent: false,
      reason: uploadJson?.error?.message || "WhatsApp Cloud media upload failed.",
    };
  }

  const templateName = (process.env.WHATSAPP_INVOICE_TEMPLATE_NAME || "").trim();
  const templateLang = (process.env.WHATSAPP_TEMPLATE_LANG || "en").trim();

  const messagePayload = templateName
    ? {
        messaging_product: "whatsapp",
        to: normalizedPhone,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLang },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: { id: uploadJson.id, filename },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                { type: "text", text: String(record.guest_name || "Guest") },
                { type: "text", text: String(record.invoice_number) },
                { type: "text", text: `INR ${formatAmountPlain(record.grand_total)}` },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: normalizedPhone,
        type: "document",
        document: {
          id: uploadJson.id,
          filename,
          caption: `${OFFICIAL_BUSINESS_NAME} Invoice ${record.invoice_number} | Total: ₹${formatAmountPlain(
            record.grand_total
          )} | Balance Due: ₹${formatAmountPlain(record.outstanding_balance)}`,
        },
      };

  const msgRes = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messagePayload),
  });
  const msgJson = await msgRes.json().catch(() => ({}));
  if (!msgRes.ok) {
    return {
      configured: true,
      sent: false,
      reason:
        msgJson?.error?.message ||
        "WhatsApp Business API requires an active 24h customer window or approved template.",
    };
  }

  return {
    configured: true,
    sent: true,
    provider: "whatsapp_cloud_api",
    messageId: msgJson?.messages?.[0]?.id || "",
  };
}

async function logDelivery(supabaseAdmin, entry) {
  try {
    const { error } = await supabaseAdmin.from("invoice_delivery_logs").insert(entry);
    if (error && /accepted_recipients|rejected_recipients|smtp_response/i.test(error.message || "")) {
      const { accepted_recipients, rejected_recipients, smtp_response, ...fallbackEntry } = entry;
      await supabaseAdmin.from("invoice_delivery_logs").insert(fallbackEntry);
    }
  } catch {
    // Non-blocking if migration table was not added yet
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!isOriginAllowed(req)) {
    return res.status(403).json({ error: "Origin not authorized." });
  }
  const clientIp = getClientIp(req);
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({ error: "Too many requests. Please try again in a few minutes." });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return res.status(500).json({
      error:
        "Server configuration incomplete: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Vercel Environment Variables.",
    });
  }

  const staffAuth = await authenticateStaff(req, supabaseAdmin);
  if (!staffAuth.ok) {
    return res.status(staffAuth.status).json({ error: staffAuth.error });
  }

  const {
    action,
    invoiceId,
    pdfBase64,
    idempotencyKey,
    useWhatsappCloud = true,
  } = req.body || {};

  if (!["email", "whatsapp"].includes(action)) {
    return res.status(400).json({ error: "Unsupported action. Use 'email' or 'whatsapp'." });
  }

  if (!invoiceId || !Number.isFinite(Number(invoiceId))) {
    return res.status(400).json({
      error: "Please finalize and save this invoice in Supabase first before emailing or sharing it.",
    });
  }

  if (idempotencyKey) {
    const prev = idempotencyCache.get(`${action}:${invoiceId}:${idempotencyKey}`);
    if (prev && Date.now() - prev.ts < 60_000) {
      return res.status(prev.status).json(prev.body);
    }
  }

  if (!pdfBase64 || typeof pdfBase64 !== "string" || pdfBase64.length > MAX_PDF_BASE64_CHARS) {
    return res.status(400).json({ error: "Missing or oversized invoice PDF attachment." });
  }

  const pdfBuffer = Buffer.from(pdfBase64, "base64");
  if (pdfBuffer.length < 200 || !pdfBuffer.subarray(0, 4).toString("ascii").startsWith("%PDF")) {
    return res.status(400).json({ error: "Invalid PDF binary payload." });
  }

  // Fetch authoritative invoice + booking record from PostgreSQL (never trust client-submitted billing values)
  const { data: dbInvoice, error: invErr } = await supabaseAdmin
    .from("invoices")
    .select("*")
    .eq("id", Number(invoiceId))
    .single();

  if (invErr || !dbInvoice) {
    return res.status(404).json({ error: "Invoice record not found in Supabase database." });
  }

  const { data: dbBooking } = await supabaseAdmin
    .from("bookings")
    .select("id, reference, email, phone, guest_name, room_type_name, check_in, check_out, status")
    .eq("id", dbInvoice.booking_id)
    .single();

  const authoritativeRecord = {
    ...dbInvoice,
    guest_name: dbInvoice.guest_name || dbBooking?.guest_name || "Guest",
    guest_email: (dbBooking?.email || dbInvoice.guest_email || "").trim(),
    guest_phone: (dbBooking?.phone || dbInvoice.guest_phone || "").trim(),
    room_type_name: dbInvoice.room_type_name || dbBooking?.room_type_name || "Homestay Stay",
    check_in: dbInvoice.check_in || dbBooking?.check_in || "",
    check_out: dbInvoice.check_out || dbBooking?.check_out || "",
    booking_reference: dbBooking?.reference || `#${dbInvoice.booking_id}`,
  };

  const safeInvoiceNum = String(authoritativeRecord.invoice_number || authoritativeRecord.id).replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );
  const filename = `Mulberry-Invoice-${safeInvoiceNum}.pdf`;
  const storagePath = `booking-${authoritativeRecord.booking_id}/${filename}`;

  // Upload PDF securely to private `invoices` bucket
  const { error: uploadErr } = await supabaseAdmin.storage
    .from("invoices")
    .upload(storagePath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadErr) {
    return res.status(500).json({
      error: `Failed to store invoice PDF in private bucket: ${uploadErr.message}`,
    });
  }

  await supabaseAdmin
    .from("invoices")
    .update({ storage_object_path: storagePath, updated_at: new Date().toISOString() })
    .eq("id", authoritativeRecord.id);

  // ==========================
  // ACTION 1: DIRECT EMAIL
  // ==========================
  if (action === "email") {
    const recipientEmail = authoritativeRecord.guest_email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipientEmail)) {
      return res.status(400).json({
        error: "The guest booking does not contain a valid email address.",
      });
    }

    const dedupeKey = `${authoritativeRecord.id}:${recipientEmail.toLowerCase()}`;
    const lastSentAt = recentInvoiceEmailCache.get(dedupeKey);
    if (lastSentAt && Date.now() - lastSentAt < EMAIL_DUPLICATE_COOLDOWN_MS) {
      return res.status(409).json({
        sent: false,
        error: `Duplicate request prevented: invoice ${authoritativeRecord.invoice_number} was already submitted to ${recipientEmail} within the last 60 seconds.`,
        recipient: recipientEmail,
        invoiceNumber: authoritativeRecord.invoice_number,
      });
    }

    const cutoffIso = new Date(Date.now() - EMAIL_DUPLICATE_COOLDOWN_MS).toISOString();
    const { data: recentDbSend } = await supabaseAdmin
      .from("invoice_delivery_logs")
      .select("id, created_at")
      .eq("invoice_id", authoritativeRecord.id)
      .eq("channel", "email")
      .eq("recipient", recipientEmail)
      .eq("status", "sent")
      .gte("created_at", cutoffIso)
      .limit(1);

    if (Array.isArray(recentDbSend) && recentDbSend.length > 0) {
      return res.status(409).json({
        sent: false,
        error: `Duplicate submission blocked: invoice ${authoritativeRecord.invoice_number} was recently sent to ${recipientEmail}. Wait 60 seconds before retrying.`,
        recipient: recipientEmail,
        invoiceNumber: authoritativeRecord.invoice_number,
      });
    }

    const { subject, textBody, htmlBody } = buildInvoiceEmailContent(authoritativeRecord);

    try {
      const result = await sendInvoiceEmailDirect({
        toEmail: recipientEmail,
        subject,
        textBody,
        htmlBody,
        pdfBase64,
        filename,
      });

      const acceptedList = result.accepted || [recipientEmail];
      const rejectedList = result.rejected || [];
      const smtpResp = result.smtpResponse || "";
      const nowIso = new Date().toISOString();

      recentInvoiceEmailCache.set(dedupeKey, Date.now());

      await supabaseAdmin
        .from("invoices")
        .update({
          last_email_status: "sent",
          last_email_error: "",
          last_email_message_id: result.messageId || "",
          last_emailed_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", authoritativeRecord.id);

      await logDelivery(supabaseAdmin, {
        invoice_id: authoritativeRecord.id,
        invoice_number: authoritativeRecord.invoice_number,
        booking_id: authoritativeRecord.booking_id,
        channel: "email",
        recipient: recipientEmail,
        delivery_mode: "direct_attachment",
        status: "sent",
        provider: result.provider,
        provider_message_id: result.messageId || "",
        accepted_recipients: acceptedList,
        rejected_recipients: rejectedList,
        smtp_response: smtpResp,
        error_message: "",
        sent_by: staffAuth.user.id,
      });

      const responseBody = {
        sent: true,
        smtpAccepted: true,
        deliveryStage: "smtp_accepted",
        provider: result.provider,
        messageId: result.messageId || "",
        accepted: acceptedList,
        rejected: rejectedList,
        smtpResponse: smtpResp,
        recipient: recipientEmail,
        invoiceNumber: authoritativeRecord.invoice_number,
        filename,
        note: "Message accepted by Gmail SMTP relay with PDF attachment. Recipient inbox vs. spam placement depends on Gmail/recipient authentication checks.",
      };
      if (idempotencyKey) {
        idempotencyCache.set(`${action}:${invoiceId}:${idempotencyKey}`, {
          ts: Date.now(),
          status: 200,
          body: responseBody,
        });
      }
      return res.status(200).json(responseBody);
    } catch (err) {
      const errorMsg = err?.message || "Failed to send invoice email.";
      const statusCode = err?.code === "EMAIL_NOT_CONFIGURED" ? 503 : 502;
      const nowIso = new Date().toISOString();

      await supabaseAdmin
        .from("invoices")
        .update({
          last_email_status: "failed",
          last_email_error: errorMsg,
          updated_at: nowIso,
        })
        .eq("id", authoritativeRecord.id);

      await logDelivery(supabaseAdmin, {
        invoice_id: authoritativeRecord.id,
        invoice_number: authoritativeRecord.invoice_number,
        booking_id: authoritativeRecord.booking_id,
        channel: "email",
        recipient: recipientEmail,
        delivery_mode: "direct_attachment",
        status: "failed",
        provider: "gmail_smtp",
        provider_message_id: err?.messageId || "",
        accepted_recipients: err?.accepted || [],
        rejected_recipients: err?.rejected || [],
        smtp_response: err?.smtpResponse || "",
        error_message: errorMsg,
        sent_by: staffAuth.user.id,
      });

      return res.status(statusCode).json({
        sent: false,
        smtpAccepted: false,
        error: errorMsg,
        accepted: err?.accepted || [],
        rejected: err?.rejected || [],
        recipient: recipientEmail,
        invoiceNumber: authoritativeRecord.invoice_number,
      });
    }
  }

  // ==========================
  // ACTION 2: WHATSAPP SHARE
  // ==========================
  const normalizedPhone = normalizeGuestPhoneWithCountryCode(authoritativeRecord.guest_phone);
  if (!normalizedPhone) {
    return res.status(400).json({
      error: "Guest mobile number on this booking is missing or invalid. Add a valid mobile number with country code.",
    });
  }

  const { data: signedData, error: signErr } = await supabaseAdmin.storage
    .from("invoices")
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

  if (signErr || !signedData?.signedUrl) {
    return res.status(500).json({
      error: `Failed to create secure expiring invoice URL: ${signErr?.message || "unknown error"}`,
    });
  }

  const expiresAtIso = new Date(Date.now() + SIGNED_URL_TTL_SECONDS * 1000).toISOString();
  const whatsappMessage = buildWhatsappInvoiceMessage(authoritativeRecord, signedData.signedUrl);
  const whatsappUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(whatsappMessage)}`;

  let cloudDelivery = { configured: false, sent: false };
  if (useWhatsappCloud !== false) {
    cloudDelivery = await sendViaWhatsappCloudApi({
      normalizedPhone,
      filename,
      pdfBuffer,
      record: authoritativeRecord,
    }).catch((err) => ({
      configured: true,
      sent: false,
      reason: err?.message || "WhatsApp Cloud API request failed.",
    }));
  }

  const waStatus = cloudDelivery.sent ? "sent" : "link_generated";
  const nowIso = new Date().toISOString();

  await supabaseAdmin
    .from("invoices")
    .update({
      last_whatsapp_status: waStatus,
      last_whatsapp_message_id: cloudDelivery.messageId || "",
      last_whatsapp_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", authoritativeRecord.id);

  await logDelivery(supabaseAdmin, {
    invoice_id: authoritativeRecord.id,
    invoice_number: authoritativeRecord.invoice_number,
    booking_id: authoritativeRecord.booking_id,
    channel: "whatsapp",
    recipient: normalizedPhone,
    delivery_mode: cloudDelivery.sent ? "whatsapp_cloud_document" : "signed_url_or_web_share",
    status: waStatus,
    provider: cloudDelivery.sent ? "whatsapp_cloud_api" : "supabase_signed_url",
    provider_message_id: cloudDelivery.messageId || "",
    signed_url_expires_at: expiresAtIso,
    error_message: cloudDelivery.sent ? "" : cloudDelivery.reason || "",
    sent_by: staffAuth.user.id,
  });

  const responseBody = {
    ok: true,
    invoiceNumber: authoritativeRecord.invoice_number,
    filename,
    normalizedPhone,
    signedUrl: signedData.signedUrl,
    expiresInSeconds: SIGNED_URL_TTL_SECONDS,
    expiresAt: expiresAtIso,
    whatsappMessage,
    whatsappUrl,
    cloudDelivery,
  };

  if (idempotencyKey) {
    idempotencyCache.set(`${action}:${invoiceId}:${idempotencyKey}`, {
      ts: Date.now(),
      status: 200,
      body: responseBody,
    });
  }

  return res.status(200).json(responseBody);
}
