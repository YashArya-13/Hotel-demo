import nodemailer from "nodemailer";

// In-memory rate limit & idempotency store per serverless container
const rateBucket = new Map();
const seenSubmissions = new Map();

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;
const MAX_PDF_BASE64_CHARS = 2_800_000; // ~2 MB binary cap

function normalizePhoneDigits(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function isOriginAllowed(req) {
  const origin = req.headers.origin || "";
  const referer = req.headers.referer || "";
  const candidate = origin || (referer ? new URL(referer).origin : "");

  // Allow direct server-side / same-host requests if no cross-origin header
  if (!candidate) return true;

  const allowed = new Set(
    String(process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  );

  if (process.env.VERCEL_URL) {
    allowed.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  // Always allow localhost development origins when not strict-locked or in dev
  if (process.env.NODE_ENV !== "production" || allowed.size === 0) {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(candidate)) {
      return true;
    }
    if (allowed.size === 0) return true;
  }

  return allowed.has(candidate.replace(/\/+$/, ""));
}

function checkRateLimit(ip) {
  const now = Date.now();
  const timestamps = (rateBucket.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  timestamps.push(now);
  rateBucket.set(ip, timestamps);
  return true;
}

function validateBookingPayload(booking) {
  if (!booking || typeof booking !== "object") return "Missing booking details.";
  if (!String(booking.guest_name || "").trim() || String(booking.guest_name).trim().length < 2) {
    return "Invalid customer name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(booking.email || "").trim())) {
    return "Invalid customer email address.";
  }
  const phoneDigits = String(booking.phone || "").replace(/\D/g, "");
  if (phoneDigits.length < 8 || phoneDigits.length > 15) {
    return "Invalid customer contact number.";
  }
  if (!booking.check_in || !booking.check_out || booking.check_out <= booking.check_in) {
    return "Invalid check-in / check-out date range.";
  }
  return null;
}

async function verifyTurnstileToken(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { verified: true, required: false };
  if (!token) return { verified: false, required: true, error: "CAPTCHA verification required." };

  const form = new URLSearchParams();
  form.append("secret", secret);
  form.append("response", token);
  if (ip && ip !== "unknown") form.append("remoteip", ip);

  const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const result = await verifyRes.json();
  if (!result.success) {
    return { verified: false, required: true, error: "CAPTCHA verification failed." };
  }
  return { verified: true, required: true };
}

async function sendEmailWithPdf({ booking, pdfBase64, filename, formattedTotal }) {
  const ownerEmail = process.env.OWNER_EMAIL || process.env.SMTP_USER || "";
  const fromEmail = process.env.FROM_EMAIL || process.env.SMTP_USER || "reservations@mulberryhotel.com";
  const statusLabel = booking.status || "Pending Confirmation";
  const servicesText = booking.extras?.length ? booking.extras.join(", ") : "Standard Sanctuary Arrival";

  const htmlBody = `
    <div style="font-family: Georgia, serif; color: #191e1a; background: #faf8f4; padding: 28px; max-width: 640px; margin: auto; border: 1px solid #d4b67e;">
      <div style="background: #0a0d0b; color: #faf8f4; padding: 20px 24px; border-bottom: 3px solid #1b2e22;">
        <h2 style="margin: 0 0 4px; letter-spacing: 2px; color: #d4b67e;">MULBERRY HOTEL &amp; PRIVATE RESERVE</h2>
        <p style="margin: 0; font-family: Arial, sans-serif; font-size: 11px; color: #c3ccc5;">Bailpokhra · Ramnagar · Jim Corbett Foothills · Uttarakhand</p>
      </div>
      <div style="padding: 24px; background: #ffffff; border: 1px solid #e5e0d6;">
        <p style="font-family: Arial, sans-serif; font-size: 14px;">Dear <strong>${booking.guest_name}</strong>,</p>
        <p style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6;">
          Thank you for your reservation enquiry at Mulberry Hotel &amp; Private Reserve. Your branded reservation PDF is attached to this email.
        </p>
        <div style="background: #1b2e22; color: #d4b67e; font-family: Arial, sans-serif; font-size: 12px; font-weight: bold; padding: 10px 14px; margin: 16px 0;">
          Status: ${statusLabel} &nbsp;|&nbsp; Reference: ${booking.reference || `#${booking.id}`}
        </div>
        <table style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 13px; margin: 12px 0; border: 1px solid #e5e0d6;">
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Room Type</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.room_type_name}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Check-In</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.check_in} (2:00 PM)</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Check-Out</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.check_out} (11:00 AM)</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Duration &amp; Guests</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.nights} night(s) · ${booking.guests} guest(s)</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Selected Services</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${servicesText}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: bold;">Estimated Total</td><td style="padding: 8px 12px;">${formattedTotal || `INR ${booking.estimated_total}`}</td></tr>
        </table>
        <p style="font-family: Arial, sans-serif; font-size: 12px; color: #59544d; margin-top: 16px;">
          Our front desk team will confirm availability shortly. For immediate assistance, reach us at +91 95488 14363.
        </p>
      </div>
    </div>
  `;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Mulberry Hotel Concierge" <${fromEmail}>`,
      to: booking.email,
      cc: ownerEmail && ownerEmail !== booking.email ? ownerEmail : undefined,
      subject: `Mulberry Hotel Reservation ${booking.reference || `#${booking.id}`} — ${statusLabel}`,
      html: htmlBody,
      attachments: [
        {
          filename,
          content: Buffer.from(pdfBase64, "base64"),
          contentType: "application/pdf",
        },
      ],
    });

    return { sent: true, provider: "smtp" };
  }

  if (process.env.RESEND_API_KEY) {
    const recipients = [booking.email];
    if (ownerEmail && ownerEmail !== booking.email) recipients.push(ownerEmail);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: recipients,
        subject: `Mulberry Hotel Reservation ${booking.reference || `#${booking.id}`} — ${statusLabel}`,
        html: htmlBody,
        attachments: [{ filename, content: pdfBase64 }],
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: await res.text() };
    }
    return { sent: true, provider: "resend" };
  }

  return { sent: false, reason: "not_configured" };
}

async function sendWhatsappDocument({ booking, pdfBase64, filename, formattedTotal }) {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) {
    return { sent: false, reason: "not_configured" };
  }

  const pdfBuffer = Buffer.from(pdfBase64, "base64");
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", new Blob([pdfBuffer], { type: "application/pdf" }), filename);

  const uploadRes = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!uploadRes.ok) {
    return { sent: false, reason: await uploadRes.text() };
  }

  const { id: mediaId } = await uploadRes.json();
  const caption = `Mulberry Hotel Reservation ${booking.reference || `#${booking.id}`} (${booking.status || "Pending Confirmation"}) · ${booking.room_type_name} (${booking.check_in} to ${booking.check_out}) · Total: ${formattedTotal || `INR ${booking.estimated_total}`}`;

  const targets = [normalizePhoneDigits(booking.phone)];
  const ownerPhone = normalizePhoneDigits(process.env.OWNER_WHATSAPP || process.env.VITE_OWNER_WHATSAPP || "");
  if (ownerPhone && !targets.includes(ownerPhone)) {
    targets.push(ownerPhone);
  }

  for (const recipient of targets.filter(Boolean)) {
    await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "document",
        document: { id: mediaId, filename, caption },
      }),
    });
  }

  return { sent: true, provider: "whatsapp_cloud" };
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
    return res.status(429).json({ error: "Too many reservation requests. Please wait a few minutes." });
  }

  try {
    const { booking, pdfBase64, filename, formattedTotal, turnstileToken, submissionKey } = req.body || {};

    // Honeypot check
    if (booking?.honeypot) {
      return res.status(400).json({ error: "Automated submission rejected." });
    }

    // Duplicate submission protection
    if (submissionKey) {
      const prevTs = seenSubmissions.get(submissionKey);
      if (prevTs && Date.now() - prevTs < RATE_WINDOW_MS) {
        return res.status(409).json({ error: "Duplicate reservation submission detected." });
      }
      seenSubmissions.set(submissionKey, Date.now());
    }

    const validationError = validateBookingPayload(booking);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    if (!pdfBase64 || !filename || String(pdfBase64).length > MAX_PDF_BASE64_CHARS) {
      return res.status(400).json({ error: "Missing or oversized PDF attachment." });
    }

    const captcha = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!captcha.verified) {
      return res.status(403).json({ error: captcha.error || "CAPTCHA verification failed." });
    }

    const [emailResult, whatsappResult] = await Promise.all([
      sendEmailWithPdf({ booking, pdfBase64, filename, formattedTotal }).catch((err) => ({
        sent: false,
        reason: err.message,
      })),
      sendWhatsappDocument({ booking, pdfBase64, filename, formattedTotal }).catch((err) => ({
        sent: false,
        reason: err.message,
      })),
    ]);

    return res.status(200).json({
      email: emailResult,
      whatsapp: whatsappResult,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to dispatch booking PDF." });
  }
}
