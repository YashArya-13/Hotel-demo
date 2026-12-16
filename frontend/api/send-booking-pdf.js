import nodemailer from "nodemailer";

// In-memory rate limit & idempotency store per serverless container
const rateBucket = new Map();
const seenSubmissions = new Map();

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 10;
const MAX_PDF_BASE64_CHARS = 3_500_000; // ~2.5 MB binary cap

const OFFICIAL_BUSINESS_NAME = "Mulberry Homestays";
const OFFICIAL_EMAIL = "mulberryhomestay33@gmail.com";
const OFFICIAL_WHATSAPP = "918743037575";
const OFFICIAL_PHONE_DISPLAY = "+91 8743037575";
const OFFICIAL_LOCATION = "Bailpokhra, Ramnagar, Nainital, Uttarakhand, India";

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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(booking.email || booking.guest_email || "").trim())) {
    return "Invalid customer email address.";
  }
  const phoneDigits = String(booking.phone || booking.guest_phone || "").replace(/\D/g, "");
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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildBookingEmailContent({ booking, formattedTotal }) {
  const statusLabel = booking.status || "Pending Confirmation";
  const servicesText = booking.extras?.length ? booking.extras.join(", ") : "Standard Check-in";
  const refCode = booking.reference || `#${booking.id}`;
  const totalLabel = formattedTotal || `₹${Number(booking.estimated_total || 0).toLocaleString("en-IN")}`;

  const textBody = [
    `Dear ${booking.guest_name},`,
    ``,
    `Thank you for your reservation request at ${OFFICIAL_BUSINESS_NAME}. Please find your reservation folio attached as a PDF document.`,
    ``,
    `Booking Reference: ${refCode}`,
    `Status: ${statusLabel}`,
    `Room / Option: ${booking.room_type_name}`,
    `Check-in: ${booking.check_in}`,
    `Check-out: ${booking.check_out}`,
    `Duration & Guests: ${booking.nights} night(s), ${booking.guests} guest(s)`,
    `Selected Services: ${servicesText}`,
    `Estimated Total (Inclusive of Taxes): ${totalLabel}`,
    ``,
    `If you need any assistance or wish to update your arrival details, please reply directly to this email.`,
    ``,
    `Warm regards,`,
    `${OFFICIAL_BUSINESS_NAME}`,
    `${OFFICIAL_LOCATION}`,
    `Email: ${OFFICIAL_EMAIL}`,
    `Phone / WhatsApp: ${OFFICIAL_PHONE_DISPLAY}`,
  ].join("\n");

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reservation Summary - ${escapeHtml(refCode)}</title>
</head>
<body style="margin: 0; padding: 20px 12px; background-color: #fbf9f3; font-family: Arial, Helvetica, sans-serif; color: #1c2620;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d7cfc0;">
    <tr>
      <td style="background-color: #1f3327; padding: 20px 24px; border-bottom: 3px solid #b68c43;">
        <h1 style="margin: 0 0 4px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: normal; color: #fbf9f3;">
          ${OFFICIAL_BUSINESS_NAME}
        </h1>
        <p style="margin: 0; font-size: 12px; color: #e0c690;">${OFFICIAL_LOCATION}</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 24px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0 0 14px 0;">Dear ${escapeHtml(booking.guest_name)},</p>
        <p style="margin: 0 0 18px 0;">
          Thank you for your reservation request at ${OFFICIAL_BUSINESS_NAME}. Please find your reservation summary attached as a PDF document.
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse; border: 1px solid #e5e0d6; font-size: 13px; margin: 0 0 18px 0;">
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; width: 42%; background-color: #faf7f0;">Booking Reference</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(refCode)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Status</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(statusLabel)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Room / Option</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(booking.room_type_name)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Stay Dates</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(booking.check_in)} to ${escapeHtml(booking.check_out)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Duration &amp; Guests</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(booking.nights)} night(s), ${escapeHtml(booking.guests)} guest(s)</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Selected Services</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(servicesText)}</td></tr>
          <tr><td style="padding: 9px 12px; font-weight: bold; background-color: #faf7f0;">Estimated Total (Incl. Taxes)</td><td style="padding: 9px 12px; font-weight: bold;">${escapeHtml(totalLabel)}</td></tr>
        </table>
        <p style="margin: 0; font-size: 13px; color: #46544a;">
          Warm regards,<br />
          <strong>${OFFICIAL_BUSINESS_NAME}</strong><br />
          ${OFFICIAL_LOCATION}<br />
          Email: ${OFFICIAL_EMAIL} | Phone / WhatsApp: ${OFFICIAL_PHONE_DISPLAY}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { textBody, htmlBody };
}

function buildInvoiceEmailContent({ invoice }) {
  const fmt = (n) =>
    `₹${(Number(n) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  const refCode = invoice.booking_reference || `#${invoice.booking_id}`;

  const textBody = [
    `Dear ${invoice.guest_name},`,
    ``,
    `Thank you for staying with ${OFFICIAL_BUSINESS_NAME}. Please find your invoice attached as a PDF document.`,
    ``,
    `Booking Reference: ${refCode}`,
    `Invoice Number: ${invoice.invoice_number}`,
    `Room Type: ${invoice.room_type_name}`,
    `Check-in: ${invoice.check_in}`,
    `Check-out: ${invoice.check_out}`,
    `Grand Total: ${fmt(invoice.grand_total)}`,
    `Amount Paid: ${fmt(invoice.amount_received)}`,
    `Balance Due: ${fmt(invoice.outstanding_balance)}`,
    `Payment Status: ${invoice.payment_status || "Pending"}`,
    ``,
    `Warm regards,`,
    `${OFFICIAL_BUSINESS_NAME}`,
    `${OFFICIAL_LOCATION}`,
    `Email: ${OFFICIAL_EMAIL}`,
    `Phone / WhatsApp: ${OFFICIAL_PHONE_DISPLAY}`,
  ].join("\n");

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Stay Invoice - ${escapeHtml(invoice.invoice_number)}</title>
</head>
<body style="margin: 0; padding: 20px 12px; background-color: #fbf9f3; font-family: Arial, Helvetica, sans-serif; color: #1c2620;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d7cfc0;">
    <tr>
      <td style="background-color: #1f3327; padding: 20px 24px; border-bottom: 3px solid #b68c43;">
        <h1 style="margin: 0 0 4px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: normal; color: #fbf9f3;">
          ${OFFICIAL_BUSINESS_NAME}
        </h1>
        <p style="margin: 0; font-size: 12px; color: #e0c690;">${OFFICIAL_LOCATION}</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 24px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0 0 14px 0;">Dear ${escapeHtml(invoice.guest_name)},</p>
        <p style="margin: 0 0 18px 0;">
          Thank you for staying with ${OFFICIAL_BUSINESS_NAME}. Please find your invoice attached as a PDF document.
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse; border: 1px solid #e5e0d6; font-size: 13px; margin: 0 0 18px 0;">
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; width: 42%; background-color: #faf7f0;">Booking Reference</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(refCode)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Invoice Number</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(invoice.invoice_number)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Room Type</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(invoice.room_type_name)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Stay Dates</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${escapeHtml(invoice.check_in)} to ${escapeHtml(invoice.check_out)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Grand Total</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold;">${fmt(invoice.grand_total)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Amount Paid</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0;">${fmt(invoice.amount_received)}</td></tr>
          <tr><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold; background-color: #faf7f0;">Balance Due</td><td style="padding: 9px 12px; border-bottom: 1px solid #eeeae0; font-weight: bold;">${fmt(invoice.outstanding_balance)}</td></tr>
          <tr><td style="padding: 9px 12px; font-weight: bold; background-color: #faf7f0;">Payment Status</td><td style="padding: 9px 12px;">${escapeHtml(invoice.payment_status || "Pending")}</td></tr>
        </table>
        <p style="margin: 0; font-size: 13px; color: #46544a;">
          Warm regards,<br />
          <strong>${OFFICIAL_BUSINESS_NAME}</strong><br />
          ${OFFICIAL_LOCATION}<br />
          Email: ${OFFICIAL_EMAIL} | Phone / WhatsApp: ${OFFICIAL_PHONE_DISPLAY}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { textBody, htmlBody };
}

async function sendEmailWithPdf({
  toEmail,
  subject,
  textBody,
  htmlBody,
  pdfBase64,
  filename,
}) {
  const rawPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "").trim();
  const smtpHost = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || "").trim();
  const smtpPass = smtpHost.includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;

  if (smtpUser && smtpPass) {
    const senderEmail = smtpHost.includes("gmail.com")
      ? smtpUser
      : (process.env.FROM_EMAIL || smtpUser || OFFICIAL_EMAIL).trim();
    const replyToEmail = (process.env.REPLY_TO_EMAIL || senderEmail || OFFICIAL_EMAIL).trim();

    const appDomain = (() => {
      try {
        return new URL(process.env.VITE_SITE_URL || "https://mulberryhomestay.vercel.app").hostname;
      } catch {
        return "mulberryhomestay.vercel.app";
      }
    })();

    const transporter = nodemailer.createTransport({
      name: appDomain,
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    const safeMsgSlug = String(filename || "document").replace(/[^a-zA-Z0-9_-]/g, "");
    const info = await transporter.sendMail({
      from: { name: OFFICIAL_BUSINESS_NAME, address: senderEmail },
      replyTo: { name: OFFICIAL_BUSINESS_NAME, address: replyToEmail },
      to: toEmail,
      messageId: `<${safeMsgSlug}-${Date.now()}@${appDomain}>`,
      envelope: { from: senderEmail, to: toEmail },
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
    if (rejected.length > 0 || !accepted.some((a) => a.toLowerCase() === toEmail.toLowerCase())) {
      return {
        sent: false,
        provider: "smtp",
        messageId: info?.messageId || "",
        accepted,
        rejected,
        reason: `SMTP relay did not accept recipient (${rejected.join(", ") || info?.response || "rejected"}).`,
      };
    }

    return {
      sent: true,
      smtpAccepted: true,
      provider: "smtp",
      messageId: info?.messageId || "",
      accepted,
      rejected,
    };
  }

  if (process.env.RESEND_API_KEY) {
    const fromEmail = (process.env.FROM_EMAIL || OFFICIAL_EMAIL).trim();
    const replyToEmail = (process.env.REPLY_TO_EMAIL || OFFICIAL_EMAIL).trim();

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `${OFFICIAL_BUSINESS_NAME} <${fromEmail}>`,
        reply_to: replyToEmail,
        to: [toEmail],
        subject,
        text: textBody,
        html: htmlBody,
        attachments: [{ filename, content: pdfBase64 }],
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: await res.text() };
    }
    const data = await res.json().catch(() => ({}));
    return { sent: true, provider: "resend", messageId: data?.id || "", accepted: [toEmail], rejected: [] };
  }

  return { sent: false, reason: "not_configured" };
}

async function sendWhatsappDocument({ recipientPhone, caption, pdfBase64, filename }) {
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
  const targets = [normalizePhoneDigits(recipientPhone)];
  const ownerPhone = normalizePhoneDigits(
    process.env.OWNER_WHATSAPP || process.env.VITE_OWNER_WHATSAPP || OFFICIAL_WHATSAPP
  );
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
    return res.status(429).json({ error: "Too many requests. Please wait a few minutes." });
  }

  try {
    const {
      documentKind = "booking",
      booking,
      invoice,
      pdfBase64,
      filename,
      formattedTotal,
      turnstileToken,
      submissionKey,
    } = req.body || {};

    if (!pdfBase64 || !filename || String(pdfBase64).length > MAX_PDF_BASE64_CHARS) {
      return res.status(400).json({ error: "Missing or oversized PDF attachment." });
    }

    // Mode 1: Official Invoice / Billing Receipt Email from Staff Console
    if (documentKind === "invoice" && invoice) {
      const targetEmail = String(invoice.guest_email || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
        return res.status(400).json({ error: "Invalid guest email address on invoice." });
      }
      const { textBody, htmlBody } = buildInvoiceEmailContent({ invoice });
      const emailResult = await sendEmailWithPdf({
        toEmail: targetEmail,
        subject: `Your Stay Invoice - ${OFFICIAL_BUSINESS_NAME} - ${invoice.invoice_number}`,
        textBody,
        htmlBody,
        pdfBase64,
        filename,
      }).catch((err) => ({ sent: false, reason: err.message }));

      return res.status(200).json({ email: emailResult });
    }

    // Mode 2: Public Booking Confirmation PDF
    if (booking?.honeypot) {
      return res.status(400).json({ error: "Automated submission rejected." });
    }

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

    const captcha = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!captcha.verified) {
      return res.status(403).json({ error: captcha.error || "CAPTCHA verification failed." });
    }

    const caption = `${OFFICIAL_BUSINESS_NAME} Reservation ${booking.reference || `#${booking.id}`} (${booking.status || "Pending Confirmation"}) · ${booking.room_type_name} (${booking.check_in} to ${booking.check_out}) · Total: ${formattedTotal || `INR ${booking.estimated_total}`}`;
    const bookingEmail = buildBookingEmailContent({ booking, formattedTotal });

    const [emailResult, whatsappResult] = await Promise.all([
      sendEmailWithPdf({
        toEmail: booking.email,
        subject: `Your Reservation Folio - ${OFFICIAL_BUSINESS_NAME} - ${booking.reference || `#${booking.id}`}`,
        textBody: bookingEmail.textBody,
        htmlBody: bookingEmail.htmlBody,
        pdfBase64,
        filename,
      }).catch((err) => ({
        sent: false,
        reason: err.message,
      })),
      sendWhatsappDocument({
        recipientPhone: booking.phone,
        caption,
        pdfBase64,
        filename,
      }).catch((err) => ({
        sent: false,
        reason: err.message,
      })),
    ]);

    return res.status(200).json({
      email: emailResult,
      whatsapp: whatsappResult,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to dispatch PDF." });
  }
}
