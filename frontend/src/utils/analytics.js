// Privacy-conscious Google Analytics 4 (GA4) utility.
// Never sends guest PII (name, email, phone, notes) to analytics.

const DEFAULT_GA_MEASUREMENT_ID = "G-D6N7RZ9J0D";
let gaInitialized = false;

export function getGaMeasurementId() {
  const envId = (import.meta.env.VITE_GA_MEASUREMENT_ID || "").trim();
  if (/^G-[A-Z0-9]+$/i.test(envId)) {
    return envId;
  }
  if (
    typeof document !== "undefined" &&
    document.querySelector('script[src*="googletagmanager.com/gtag/js"]')
  ) {
    return DEFAULT_GA_MEASUREMENT_ID;
  }
  return "";
}

export function initAnalytics() {
  if (typeof window === "undefined" || gaInitialized) return;
  const measurementId = getGaMeasurementId();
  if (!measurementId) return;

  gaInitialized = true;
  if (
    document.querySelector(`script[src*="googletagmanager.com/gtag/js"]`) &&
    typeof window.gtag === "function"
  ) {
    // Base gtag snippet from index.html is already active; avoid double initialization.
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    anonymize_ip: true,
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  if (!document.querySelector(`script[src*="googletagmanager.com/gtag/js"]`)) {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }
}

export function trackPageView(pathname, title) {
  if (typeof window === "undefined") return;
  if (pathname && pathname.startsWith("/admin")) return;
  const measurementId = getGaMeasurementId();
  if (!measurementId || typeof window.gtag !== "function") return;

  window.gtag("event", "page_view", {
    page_path: pathname || "/",
    page_title: title || document.title,
  });
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === "undefined") return;
  const measurementId = getGaMeasurementId();
  if (!measurementId || typeof window.gtag !== "function") return;

  // Strip any accidental PII keys defensively
  const safeParams = {};
  const blockedKeys = new Set(["guest_name", "name", "email", "phone", "notes", "message"]);
  for (const [k, v] of Object.entries(params || {})) {
    if (!blockedKeys.has(k.toLowerCase()) && v !== undefined && v !== null) {
      safeParams[k] = v;
    }
  }

  window.gtag("event", eventName, safeParams);
}
