export const DEFAULT_SITE_URL = "https://www.mulberrycorbetthomestay.com";

export function normalizeSiteUrl(rawUrl) {
  const candidate = String(rawUrl || DEFAULT_SITE_URL).trim();
  const clean = candidate.replace(/\/+$/, "");
  if (/^https?:\/\/[^/\s]+/i.test(clean)) {
    return clean;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(clean)) {
    return `https://${clean}`;
  }
  return DEFAULT_SITE_URL;
}

export function getWebsiteUrl() {
  const envUrl =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env.VITE_SITE_URL
      : typeof process !== "undefined" && process.env
      ? process.env.VITE_SITE_URL
      : "";
  return normalizeSiteUrl(envUrl);
}

const OFFICIAL_WHATSAPP_DIGITS = "919410984384";

export function getOfficialWhatsappDigits() {
  const raw =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env.VITE_OWNER_WHATSAPP || import.meta.env.VITE_HOTEL_WHATSAPP
      : typeof process !== "undefined" && process.env
      ? process.env.OWNER_WHATSAPP || process.env.VITE_OWNER_WHATSAPP || process.env.VITE_HOTEL_WHATSAPP
      : "";
  const digits = String(raw || OFFICIAL_WHATSAPP_DIGITS).replace(/\D/g, "");
  return digits.length >= 10 ? digits : OFFICIAL_WHATSAPP_DIGITS;
}

export const CONTACT_INFO = {
  businessName: "Mulberry Homestays",
  shortName: "Mulberry Homestays",
  tagline: "Bailpokhra · Ramnagar · Nainital · Uttarakhand",
  email: "mulberryhomestay33@gmail.com",
  mailtoUrl: "mailto:mulberryhomestay33@gmail.com",
  whatsappDigits: OFFICIAL_WHATSAPP_DIGITS,
  whatsappDisplay: "+91 9410984384",
  phoneDisplay: "+91 9410984384",
  phoneE164: "+91-9410984384",
  telUrl: "tel:+919410984384",
  whatsappUrl: "https://wa.me/919410984384",
  location: "Bailpokhra, Ramnagar, Nainital, Uttarakhand, India",
  fullAddress: "Devi Mandir Road, Bail Pokhra, Ramnagar, Nainital, Uttarakhand, 263140, India",
  streetAddress: "Devi Mandir Road, Bail Pokhra",
  addressLocality: "Ramnagar, Nainital",
  addressRegion: "Uttarakhand",
  postalCode: "263140",
  addressCountry: "IN",
  seoBusinessName: "Mulberry Homestay, Corbett",
  alternateName: "Mulberry Homestays",
  googleMapsUrl: "https://maps.app.goo.gl/umSJAxr55ZLZPE649?g_st=ac",
  checkInTime: "10:00 AM",
  checkOutTime: "11:00 AM",
  taxNotice: "All displayed tariffs are inclusive of applicable taxes.",
};
