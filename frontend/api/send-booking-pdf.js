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

function buildBookingEmailHtml({ booking, formattedTotal }) {
  const statusLabel = booking.status || "Pending Confirmation";
  const servicesText = booking.extras?.length ? booking.extras.join(", ") : "Standard Check-in";
  const websiteUrl = process.env.VITE_SITE_URL || "https://mulberryhomestay.vercel.app";

  return `
    <div style="font-family: Georgia, serif; color: #1c2620; background: #fbf9f3; padding: 28px; max-width: 640px; margin: auto; border: 1px solid #b68c43;">
      <div style="background: #1f3327; color: #fbf9f3; padding: 20px 24px; border-bottom: 3px solid #b68c43;">
        <h2 style="margin: 0 0 4px; letter-spacing: 1.5px; color: #fbf9f3;">MULBERRY HOMESTAYS</h2>
        <p style="margin: 0; font-family: Arial, sans-serif; font-size: 11px; color: #e0c690;">${OFFICIAL_LOCATION}</p>
      </div>
      <div style="padding: 24px; background: #ffffff; border: 1px solid #e5e0d6;">
        <p style="font-family: Arial, sans-serif; font-size: 14px;">Dear <strong>${booking.guest_name}</strong>,</p>
        <p style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6;">
          Thank you for your reservation enquiry at ${OFFICIAL_BUSINESS_NAME}. Your reservation PDF is attached to this email.
        </p>
        <div style="background: #344a3b; color: #fbf9f3; font-family: Arial, sans-serif; font-size: 12px; font-weight: bold; padding: 10px 14px; margin: 16px 0;">
          Status: ${statusLabel} &nbsp;|&nbsp; Reference: ${booking.reference || `#${booking.id}`}
        </div>
        <table style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 13px; margin: 12px 0; border: 1px solid #e5e0d6;">
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Room / Option</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.room_type_name}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Check-In</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.check_in} (10:00 AM)</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Check-Out</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.check_out} (11:00 AM)</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Duration &amp; Guests</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${booking.nights} night(s) · ${booking.guests} guest(s)</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Selected Services</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${servicesText}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: bold;">Estimated Total (Inclusive of Taxes)</td><td style="padding: 8px 12px;">${formattedTotal || `INR ${booking.estimated_total}`}</td></tr>
        </table>
        <p style="font-family: Arial, sans-serif; font-size: 12px; color: #556159; margin-top: 16px;">
          All displayed prices are inclusive of applicable taxes.<br/>
          WhatsApp: ${OFFICIAL_PHONE_DISPLAY} &nbsp;|&nbsp; Email: ${OFFICIAL_EMAIL} &nbsp;|&nbsp; ${websiteUrl}
        </p>
      </div>
    </div>
  `;
}

function buildInvoiceEmailHtml({ invoice }) {
  const isTaxInvoice = Boolean(
    invoice.is_gst_registered && invoice.gstin_snapshot && invoice.document_type === "TAX_INVOICE"
  );
  const titleLabel = isTaxInvoice ? "Tax Invoice" : "Billing Receipt";
  const websiteUrl = process.env.VITE_SITE_URL || "https://mulberryhomestay.vercel.app";

  const fmt = (n) =>
    `INR ${(Number(n) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return `
    <div style="font-family: Georgia, serif; color: #1c2620; background: #fbf9f3; padding: 28px; max-width: 640px; margin: auto; border: 1px solid #b68c43;">
      <div style="background: #1f3327; color: #fbf9f3; padding: 20px 24px; border-bottom: 3px solid #b68c43;">
        <h2 style="margin: 0 0 4px; letter-spacing: 1.5px; color: #fbf9f3;">MULBERRY HOMESTAYS</h2>
        <p style="margin: 0; font-family: Arial, sans-serif; font-size: 11px; color: #e0c690;">${OFFICIAL_LOCATION}</p>
      </div>
      <div style="padding: 24px; background: #ffffff; border: 1px solid #e5e0d6;">
        <p style="font-family: Arial, sans-serif; font-size: 14px;">Dear <strong>${invoice.guest_name}</strong>,</p>
        <p style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6;">
          Please find attached your official ${titleLabel} (<strong>${invoice.invoice_number}</strong>) from ${OFFICIAL_BUSINESS_NAME}.
        </p>
        <div style="background: #344a3b; color: #fbf9f3; font-family: Arial, sans-serif; font-size: 12px; font-weight: bold; padding: 10px 14px; margin: 16px 0;">
          ${titleLabel}: ${invoice.invoice_number} &nbsp;|&nbsp; Booking Ref: ${invoice.booking_reference || `#${invoice.booking_id}`}
        </div>
        <table style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 13px; margin: 12px 0; border: 1px solid #e5e0d6;">
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Stay Dates</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${invoice.check_in} to ${invoice.check_out}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Room / Package</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${invoice.room_type_name}${invoice.assigned_room_number ? ` (Room ${invoice.assigned_room_number})` : ""}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Grand Total (Inclusive)</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;"><strong>${fmt(invoice.grand_total)}</strong></td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Amount Received</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${fmt(invoice.amount_received)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: bold;">Outstanding Balance</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee;"><strong>${fmt(invoice.outstanding_balance)}</strong></td></tr>
          <tr><td style="padding: 8px 12px; font-weight: bold;">Payment Status</td><td style="padding: 8px 12px;">${invoice.payment_status} (${invoice.payment_method || "Pay on Arrival"})</td></tr>
        </table>
        <p style="font-family: Arial, sans-serif; font-size: 12px; color: #556159; margin-top: 16px;">
          Warm regards,<br/>
          ${OFFICIAL_BUSINESS_NAME}<br/>
          WhatsApp: ${OFFICIAL_PHONE_DISPLAY} &nbsp;|&nbsp; Email: ${OFFICIAL_EMAIL}<br/>
          ${websiteUrl}
        </p>
      </div>
    </div>
  `;
}

async function sendEmailWithPdf({
  toEmail,
  subject,
  htmlBody,
  pdfBase64,
  filename,
}) {
  const ownerEmail = process.env.OWNER_EMAIL || process.env.SMTP_USER || OFFICIAL_EMAIL;
  const fromEmail = process.env.FROM_EMAIL || process.env.SMTP_USER || OFFICIAL_EMAIL;
  const replyToEmail = process.env.REPLY_TO_EMAIL || OFFICIAL_EMAIL;

  const rawPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "").trim();
  const smtpHost = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || "").trim();
  const smtpPass = smtpHost.includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;

  if (smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"${OFFICIAL_BUSINESS_NAME}" <${fromEmail}>`,
      replyTo: replyToEmail,
      to: toEmail,
      cc: ownerEmail && ownerEmail !== toEmail ? ownerEmail : undefined,
      subject,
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
    const recipients = [toEmail];
    if (ownerEmail && ownerEmail !== toEmail) recipients.push(ownerEmail);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        reply_to: replyToEmail,
        to: recipients,
        subject,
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
      const isTax = Boolean(invoice.is_gst_registered && invoice.gstin_snapshot && invoice.document_type === "TAX_INVOICE");
      const emailResult = await sendEmailWithPdf({
        toEmail: targetEmail,
        subject: `${OFFICIAL_BUSINESS_NAME} ${isTax ? "Tax Invoice" : "Billing Receipt"} ${invoice.invoice_number} — ${invoice.payment_status}`,
        htmlBody: buildInvoiceEmailHtml({ invoice }),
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

    const [emailResult, whatsappResult] = await Promise.all([
      sendEmailWithPdf({
        toEmail: booking.email,
        subject: `${OFFICIAL_BUSINESS_NAME} Reservation ${booking.reference || `#${booking.id}`} — ${booking.status || "Pending Confirmation"}`,
        htmlBody: buildBookingEmailHtml({ booking, formattedTotal }),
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
