import crypto from "node:crypto";

const DEFAULT_TOKEN_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 days

function getSigningSecret() {
  const secret = (
    process.env.FEEDBACK_TOKEN_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  if (!secret) {
    throw new Error("Server signing secret is missing (set SUPABASE_SERVICE_ROLE_KEY or FEEDBACK_TOKEN_SECRET).");
  }
  return secret;
}

export function hashGuestEmail(email) {
  return crypto
    .createHash("sha256")
    .update(String(email || "").trim().toLowerCase())
    .digest("hex")
    .slice(0, 16);
}

export function createFeedbackToken({
  bookingId,
  bookingReference,
  guestEmail,
  ttlSeconds = DEFAULT_TOKEN_TTL_SECONDS,
}) {
  const secret = getSigningSecret();
  const jti = crypto.randomUUID();
  const payload = {
    bid: Number(bookingId),
    ref: String(bookingReference || `#${bookingId}`),
    eh: hashGuestEmail(guestEmail),
    jti,
    exp: Math.floor(Date.now() / 1000) + Math.max(3600, Number(ttlSeconds) || DEFAULT_TOKEN_TTL_SECONDS),
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return {
    token: `${encoded}.${sig}`,
    jti,
    expiresAtIso: new Date(payload.exp * 1000).toISOString(),
  };
}

export function verifyFeedbackToken(rawToken) {
  const secret = getSigningSecret();
  const token = String(rawToken || "").trim();
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) {
    return { valid: false, error: "Invalid feedback link format." };
  }

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) {
    return { valid: false, error: "Malformed feedback token." };
  }

  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, error: "Feedback link signature could not be verified." };
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload?.bid || !payload?.exp || !payload?.jti) {
      return { valid: false, error: "Incomplete feedback token payload." };
    }
    if (Math.floor(Date.now() / 1000) > Number(payload.exp)) {
      return { valid: false, error: "This feedback link has expired. You can still submit feedback using your booking reference." };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, error: "Unable to decode feedback token." };
  }
}

export function buildFeedbackUrl(token) {
  const siteUrl = String(
    process.env.VITE_SITE_URL || "https://www.mulberrycorbetthomestay.com"
  )
    .trim()
    .replace(/\/+$/, "");
  return `${siteUrl}/feedback?token=${encodeURIComponent(token)}`;
}
