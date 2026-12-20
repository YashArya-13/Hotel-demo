import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import {
  createFeedbackToken,
  verifyFeedbackToken,
  hashGuestEmail,
  buildFeedbackUrl,
} from "./_lib/feedbackTokens.js";
import { CONTACT_INFO } from "../src/config/contactConfig.js";

const OFFICIAL_BUSINESS_NAME = CONTACT_INFO.businessName;
const OFFICIAL_EMAIL = CONTACT_INFO.email;
const OFFICIAL_PHONE_DISPLAY = CONTACT_INFO.whatsappDisplay;
const OFFICIAL_ADDRESS_FULL = "Devi Mandir Road, Bailpokhra, Ramnagar, Nainital, Uttarakhand 263140";

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_PUBLIC_SUBMISSIONS_PER_IP = 6;
const rateBucket = new Map();

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function checkRateLimit(ip, maxRequests = MAX_PUBLIC_SUBMISSIONS_PER_IP) {
  const now = Date.now();
  const hits = (rateBucket.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (hits.length >= maxRequests) return false;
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

function getSupabaseAdminClient() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceRoleKey) return null;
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
    return { ok: false, status: 401, error: "Invalid or expired staff session." };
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
      error: "Unauthorized: only active admin or receptionist staff can send feedback invitations.",
    };
  }
  return { ok: true, user: userData.user, profile };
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
    return { verified: false, error: "CAPTCHA verification failed." };
  }
  return { verified: true };
}

export function sanitizeReviewText(raw, maxLen = 1000) {
  const cleaned = String(raw || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, maxLen);
}

export function sanitizeMultilineText(raw, maxLen = 3000) {
  const cleaned = String(raw || "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
  return cleaned.slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function validateRating(val, label) {
  const num = Number(val);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return `${label} must be between 1 and 5 stars.`;
  }
  return null;
}

export function buildFeedbackInvitationEmail({ guestName, feedbackUrl }) {
  const subject = `How Was Your Stay? | ${OFFICIAL_BUSINESS_NAME}`;

  const textBody = [
    `Dear ${guestName},`,
    ``,
    `Thank you for choosing ${OFFICIAL_BUSINESS_NAME}. We hope you enjoyed your stay with us.`,
    `We would love to hear about your experience. Your valuable feedback helps us improve our hospitality and services.`,
    ``,
    `Share Your Experience:`,
    feedbackUrl,
    ``,
    `Warm Regards,`,
    `${OFFICIAL_BUSINESS_NAME}`,
    `${OFFICIAL_ADDRESS_FULL}`,
    `Email: ${OFFICIAL_EMAIL}`,
    `WhatsApp: ${OFFICIAL_PHONE_DISPLAY}`,
  ].join("\n");

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 16px; background-color: #ffffff; font-family: Arial, Helvetica, sans-serif; color: #1f2a22; font-size: 14px; line-height: 1.6;">
  <div style="max-width: 580px; margin: 0 auto; border-left: 4px solid #1f3327; padding-left: 16px;">
    <p style="margin: 0 0 12px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 18px; color: #1f3327;">
      ${OFFICIAL_BUSINESS_NAME}
    </p>
    <p style="margin: 0 0 14px 0;">Dear ${escapeHtml(guestName)},</p>
    <p style="margin: 0 0 12px 0;">
      Thank you for choosing ${OFFICIAL_BUSINESS_NAME}. We hope you enjoyed your stay with us.
    </p>
    <p style="margin: 0 0 18px 0;">
      We would love to hear about your experience. Your valuable feedback helps us improve our hospitality and services.
    </p>
    <p style="margin: 0 0 20px 0;">
      <a href="${escapeHtml(feedbackUrl)}" style="display: inline-block; background-color: #1f3327; color: #fbf9f3; text-decoration: none; padding: 11px 22px; font-weight: bold; font-size: 13px; border-radius: 4px;">
        Share Your Experience
      </a>
    </p>
    <p style="margin: 0; font-size: 13px; color: #4a594e;">
      Warm Regards,<br />
      <strong style="color: #1f3327;">${OFFICIAL_BUSINESS_NAME}</strong><br />
      ${OFFICIAL_ADDRESS_FULL}<br />
      Email: ${OFFICIAL_EMAIL} | WhatsApp: ${OFFICIAL_PHONE_DISPLAY}
    </p>
  </div>
</body>
</html>`;

  return { subject, textBody, htmlBody };
}

async function sendInvitationEmail({ toEmail, guestName, feedbackUrl }) {
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || "").trim();
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const rawPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "").trim();
  const pass = host.includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;

  if (!user || !pass) {
    const err = new Error(
      "Gmail SMTP credentials are not configured on the server (SMTP_USER / SMTP_PASS)."
    );
    err.code = "EMAIL_NOT_CONFIGURED";
    throw err;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;
  const senderEmail = host.includes("gmail.com")
    ? user
    : (process.env.FROM_EMAIL || user || OFFICIAL_EMAIL).trim();
  const replyToEmail = (process.env.REPLY_TO_EMAIL || senderEmail || OFFICIAL_EMAIL).trim();
  const appDomain = (() => {
    try {
      return new URL(process.env.VITE_SITE_URL || "https://www.mulberrycorbetthomestay.com").hostname;
    } catch {
      return "www.mulberrycorbetthomestay.com";
    }
  })();

  const { subject, textBody, htmlBody } = buildFeedbackInvitationEmail({ guestName, feedbackUrl });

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

  const info = await transporter.sendMail({
    from: { name: OFFICIAL_BUSINESS_NAME, address: senderEmail },
    replyTo: { name: OFFICIAL_BUSINESS_NAME, address: replyToEmail },
    to: toEmail,
    messageId: `<feedback-invite-${Date.now()}@${appDomain}>`,
    envelope: { from: senderEmail, to: toEmail },
    subject,
    text: textBody,
    html: htmlBody,
  });

  const accepted = Array.isArray(info?.accepted) ? info.accepted.map(String) : [];
  const rejected = Array.isArray(info?.rejected) ? info.rejected.map(String) : [];
  if (rejected.length > 0 || !accepted.some((a) => a.toLowerCase() === toEmail.toLowerCase())) {
    throw new Error(`SMTP relay did not accept ${toEmail}.`);
  }

  return {
    provider: "gmail_smtp",
    messageId: info?.messageId || "",
    accepted,
  };
}

export default async function handler(req, res) {
  if (!isOriginAllowed(req)) {
    return res.status(403).json({ error: "Origin not authorized." });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return res.status(500).json({
      error: "Server configuration incomplete: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.",
    });
  }

  // ==========================
  // GET: Validate Signed Feedback Token (returns minimal non-PII prefill ONLY)
  // ==========================
  if (req.method === "GET") {
    const rawToken =
      req.query?.token ||
      (() => {
        try {
          const u = new URL(req.url || "", "http://localhost");
          return u.searchParams.get("token") || "";
        } catch {
          return "";
        }
      })();

    if (!rawToken) {
      return res.status(400).json({ valid: false, error: "Feedback token is required." });
    }

    const verified = verifyFeedbackToken(rawToken);
    if (!verified.valid) {
      return res.status(401).json({ valid: false, error: verified.error });
    }

    const { data: booking, error: bkErr } = await supabaseAdmin
      .from("bookings")
      .select("id, reference, guest_name, email, room_type_name, check_in, check_out, status")
      .eq("id", verified.payload.bid)
      .single();

    if (bkErr || !booking) {
      return res.status(404).json({ valid: false, error: "Associated stay booking not found." });
    }

    if (hashGuestEmail(booking.email) !== verified.payload.eh) {
      return res.status(401).json({ valid: false, error: "Feedback token does not match stay." });
    }

    const { data: existingVerified } = await supabaseAdmin
      .from("guest_reviews")
      .select("id")
      .eq("booking_id", booking.id)
      .eq("is_verified_stay", true)
      .limit(1);

    return res.status(200).json({
      valid: true,
      alreadySubmitted: Array.isArray(existingVerified) && existingVerified.length > 0,
      bookingReference: booking.reference || `#${booking.id}`,
      guestName: booking.guest_name,
      roomTypeName: booking.room_type_name,
      checkIn: booking.check_in,
      checkOut: booking.check_out,
      isCompletedStay: booking.status === "Completed",
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const clientIp = getClientIp(req);
  const { action = "submit" } = req.body || {};

  // ==========================
  // ACTION A: Staff Send Feedback Invitation Email
  // ==========================
  if (action === "send_invitation") {
    if (!checkRateLimit(`staff:${clientIp}`, 30)) {
      return res.status(429).json({ error: "Too many invitation requests. Try again shortly." });
    }

    const staffAuth = await authenticateStaff(req, supabaseAdmin);
    if (!staffAuth.ok) {
      return res.status(staffAuth.status).json({ error: staffAuth.error });
    }

    const bookingId = Number(req.body?.bookingId);
    if (!Number.isFinite(bookingId)) {
      return res.status(400).json({ error: "Valid bookingId is required." });
    }

    const { data: booking, error: bkErr } = await supabaseAdmin
      .from("bookings")
      .select("id, reference, guest_name, email, status")
      .eq("id", bookingId)
      .single();

    if (bkErr || !booking) {
      return res.status(404).json({ error: "Booking not found." });
    }

    if (booking.status !== "Completed") {
      return res.status(400).json({
        error: "Feedback invitations can only be sent after the guest stay is marked Completed (checked out).",
      });
    }

    const targetEmail = String(booking.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      return res.status(400).json({ error: "Booking does not have a valid guest email address." });
    }

    // Prevent duplicate automated invitations for the same booking
    const { data: existingInv } = await supabaseAdmin
      .from("feedback_invitations")
      .select("id, status, created_at")
      .eq("booking_id", booking.id)
      .maybeSingle();

    if (existingInv && existingInv.status !== "failed") {
      return res.status(409).json({
        error: `A feedback invitation was already sent for booking ${booking.reference || `#${booking.id}`}.`,
      });
    }

    const { token, jti, expiresAtIso } = createFeedbackToken({
      bookingId: booking.id,
      bookingReference: booking.reference || `#${booking.id}`,
      guestEmail: targetEmail,
    });
    const feedbackUrl = buildFeedbackUrl(token);

    try {
      const emailRes = await sendInvitationEmail({
        toEmail: targetEmail,
        guestName: booking.guest_name,
        feedbackUrl,
      });

      const inviteRow = {
        booking_id: booking.id,
        booking_reference: booking.reference || `#${booking.id}`,
        recipient_email: targetEmail,
        token_jti: jti,
        expires_at: expiresAtIso,
        provider: emailRes.provider,
        provider_message_id: emailRes.messageId || "",
        status: "sent",
        error_message: "",
        sent_by: staffAuth.user.id,
      };

      if (existingInv) {
        await supabaseAdmin.from("feedback_invitations").update(inviteRow).eq("id", existingInv.id);
      } else {
        await supabaseAdmin.from("feedback_invitations").insert(inviteRow);
      }

      return res.status(200).json({
        sent: true,
        recipient: targetEmail,
        provider: emailRes.provider,
        messageId: emailRes.messageId || "",
        expiresAt: expiresAtIso,
      });
    } catch (err) {
      const statusCode = err?.code === "EMAIL_NOT_CONFIGURED" ? 503 : 502;
      const errMsg = err?.message || "Failed to send feedback invitation.";
      const failedRow = {
        booking_id: booking.id,
        booking_reference: booking.reference || `#${booking.id}`,
        recipient_email: targetEmail,
        token_jti: jti,
        expires_at: expiresAtIso,
        provider: "gmail_smtp",
        provider_message_id: "",
        status: "failed",
        error_message: errMsg,
        sent_by: staffAuth.user.id,
      };
      if (existingInv) {
        await supabaseAdmin.from("feedback_invitations").update(failedRow).eq("id", existingInv.id);
      } else {
        await supabaseAdmin.from("feedback_invitations").insert(failedRow);
      }
      return res.status(statusCode).json({ sent: false, error: errMsg });
    }
  }

  // ==========================
  // ACTION B: Public Guest Feedback Submission
  // ==========================
  if (action !== "submit") {
    return res.status(400).json({ error: "Unsupported action." });
  }

  if (!checkRateLimit(`public:${clientIp}`, MAX_PUBLIC_SUBMISSIONS_PER_IP)) {
    return res.status(429).json({
      error: "Too many feedback submissions from this network. Please try again in a few minutes.",
    });
  }

  const payload = req.body || {};
  if (payload.honeypot) {
    return res.status(400).json({ error: "Automated submission rejected." });
  }

  const captcha = await verifyTurnstileToken(payload.turnstileToken, clientIp);
  if (!captcha.verified) {
    return res.status(403).json({ error: captcha.error || "CAPTCHA check failed." });
  }

  const guestName = sanitizeReviewText(payload.guest_name, 100);
  const displayName = sanitizeReviewText(payload.display_name || guestName, 100);
  const guestEmail = String(payload.guest_email || "").trim().toLowerCase().slice(0, 254);
  const bookingRefSubmitted = sanitizeReviewText(payload.booking_reference, 80);
  const reviewTitle = sanitizeReviewText(payload.review_title, 140);
  const reviewText = sanitizeMultilineText(payload.review_text, 3000);
  const privateSuggestions = sanitizeMultilineText(payload.private_suggestions, 2000);
  const publicationConsent = Boolean(payload.publication_consent);
  const rawToken = String(payload.token || "").trim();

  if (guestName.length < 2) {
    return res.status(400).json({ error: "Please enter your full name (minimum 2 characters)." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(guestEmail)) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }
  if (reviewTitle.length < 2) {
    return res.status(400).json({ error: "Please add an overall review title." });
  }
  if (reviewText.length < 10) {
    return res.status(400).json({ error: "Please write at least 10 characters in your detailed feedback." });
  }

  for (const [field, label] of [
    ["overall_rating", "Overall rating"],
    ["cleanliness_rating", "Room cleanliness rating"],
    ["hospitality_rating", "Staff & hospitality rating"],
    ["food_rating", "Food & dining rating"],
    ["facilities_rating", "Facilities rating"],
  ]) {
    const ratingErr = validateRating(payload[field], label);
    if (ratingErr) return res.status(400).json({ error: ratingErr });
  }

  let matchedBookingId = null;
  let isVerifiedStay = false;
  let redeemedTokenJti = null;

  if (rawToken) {
    const verified = verifyFeedbackToken(rawToken);
    if (!verified.valid) {
      return res.status(401).json({ error: verified.error });
    }
    const { data: bk } = await supabaseAdmin
      .from("bookings")
      .select("id, reference, email, status")
      .eq("id", verified.payload.bid)
      .single();

    if (!bk || hashGuestEmail(bk.email) !== verified.payload.eh) {
      return res.status(401).json({ error: "Feedback invitation token could not be matched to a stay." });
    }

    if (bk.status === "Completed") {
      const { data: dupCheck } = await supabaseAdmin
        .from("guest_reviews")
        .select("id")
        .eq("booking_id", bk.id)
        .eq("is_verified_stay", true)
        .limit(1);

      if (Array.isArray(dupCheck) && dupCheck.length > 0) {
        return res.status(409).json({
          error: "A verified stay review has already been submitted for this booking.",
        });
      }
      matchedBookingId = bk.id;
      isVerifiedStay = true;
      redeemedTokenJti = verified.payload.jti;
    }
  } else if (bookingRefSubmitted) {
    // Require exact booking reference + email match server-side; never expose non-matching DB rows
    const { data: bk } = await supabaseAdmin
      .from("bookings")
      .select("id, reference, email, status")
      .ilike("reference", bookingRefSubmitted)
      .ilike("email", guestEmail)
      .maybeSingle();

    if (bk && bk.status === "Completed") {
      const { data: dupCheck } = await supabaseAdmin
        .from("guest_reviews")
        .select("id")
        .eq("booking_id", bk.id)
        .eq("is_verified_stay", true)
        .limit(1);

      if (Array.isArray(dupCheck) && dupCheck.length > 0) {
        return res.status(409).json({
          error: "A verified stay review has already been submitted for this booking reference.",
        });
      }
      matchedBookingId = bk.id;
      isVerifiedStay = true;
    }
  }

  // Enforce protected defaults server-side: status is ALWAYS 'pending', is_featured ALWAYS false
  const insertPayload = {
    booking_id: matchedBookingId,
    booking_reference_submitted: bookingRefSubmitted,
    guest_name: guestName,
    guest_email: guestEmail,
    display_name: displayName || guestName,
    overall_rating: Number(payload.overall_rating),
    cleanliness_rating: Number(payload.cleanliness_rating),
    hospitality_rating: Number(payload.hospitality_rating),
    food_rating: Number(payload.food_rating),
    facilities_rating: Number(payload.facilities_rating),
    review_title: reviewTitle,
    review_text: reviewText,
    private_suggestions: privateSuggestions,
    publication_consent: publicationConsent,
    is_verified_stay: isVerifiedStay,
    status: "pending",
    is_featured: false,
    management_response: "",
    moderated_by: null,
    moderated_at: null,
    moderation_reason: "",
    published_at: null,
  };

  const { data: created, error: insertErr } = await supabaseAdmin
    .from("guest_reviews")
    .insert(insertPayload)
    .select("id, is_verified_stay, status")
    .single();

  if (insertErr) {
    if (String(insertErr.code) === "23505") {
      return res.status(409).json({
        error: "A verified stay review has already been submitted for this booking.",
      });
    }
    return res.status(500).json({ error: insertErr.message || "Could not submit feedback." });
  }

  if (redeemedTokenJti) {
    await supabaseAdmin
      .from("feedback_invitations")
      .update({ status: "redeemed", used_at: new Date().toISOString() })
      .eq("token_jti", redeemedTokenJti);
  }

  try {
    await supabaseAdmin.from("review_moderation_logs").insert({
      review_id: created.id,
      action: "submitted",
      previous_status: "",
      new_status: "pending",
      reason: isVerifiedStay ? "Verified completed stay submission" : "Submitted pending verification/moderation",
      actor_email: guestEmail,
    });
  } catch {
    // Non-blocking audit log insert
  }

  return res.status(201).json({
    ok: true,
    isVerifiedStay: Boolean(created?.is_verified_stay),
    status: "pending",
    message:
      "Thank you for sharing your experience with Mulberry Homestays. Your feedback has been received and will be reviewed by our management team.",
  });
}
