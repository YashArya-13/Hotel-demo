import {
  CONTACT_INFO,
  DEFAULT_SITE_URL,
  normalizeSiteUrl,
  getWebsiteUrl,
} from "./contactConfig.js";
import { TRAVEL_GUIDES, getGuideBySlug } from "../data/travelGuides.js";
import { LOCAL_FAQS } from "../data/localFaqs.js";

export { DEFAULT_SITE_URL, normalizeSiteUrl };

export function getConfiguredSiteUrl() {
  return getWebsiteUrl();
}

export function getCanonicalUrl(siteUrl, pathname = "/") {
  const cleanSite = normalizeSiteUrl(siteUrl);
  const cleanPath =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname || "/";
  return cleanPath === "/" ? `${cleanSite}/` : `${cleanSite}${cleanPath}`;
}

export const PROPERTY_SEO = {
  name: CONTACT_INFO.seoBusinessName || "Mulberry Homestay, Corbett",
  legalName: CONTACT_INFO.alternateName || CONTACT_INFO.businessName,
  streetAddress: CONTACT_INFO.streetAddress,
  addressLocality: CONTACT_INFO.addressLocality,
  addressRegion: CONTACT_INFO.addressRegion,
  postalCode: CONTACT_INFO.postalCode,
  addressCountry: CONTACT_INFO.addressCountry,
  telephone: CONTACT_INFO.phoneE164 || "+91-9410984384",
  email: CONTACT_INFO.email,
  googleMapsUrl: CONTACT_INFO.googleMapsUrl,
  priceRange: "₹800 – ₹7,000",
  numberOfRooms: 10,
};

export const VERIFIED_TARIFF_OFFERS = [
  { name: "Family Room (1 BHK) with Hall & Self Kitchen", price: 4500, unit: "night" },
  { name: "Family Room (2 BHK) with Hall & Self Kitchen", price: 7000, unit: "night" },
  { name: "Single Room (with A.C.)", price: 4000, unit: "night" },
  { name: "Single Room (without A.C.)", price: 3000, unit: "night" },
  { name: "Single Room (Basic)", price: 2000, unit: "night" },
  { name: "Single Bed in Room (Sharing Basis)", price: 800, unit: "night" },
];

export const VERIFIED_SERVICE_OFFERS = [
  { name: "Swimming Pool Access (On Demand)", price: 150, unit: "person" },
  { name: "Party Room (Up to 10 Families)", price: 3000, unit: "event" },
  { name: "Kitty Party Hall (Up to 10 Families)", price: 3000, unit: "event" },
  { name: "Birthday Celebration Setup (Up to 15 Persons)", price: 2500, unit: "event" },
  { name: "Conference Room (Up to 10 Persons)", price: 5000, unit: "event" },
];

export const ROUTE_SEO = {
  "/": {
    title: "Mulberry Homestay | Family Stay Near Jim Corbett, Ramnagar",
    description:
      "Stay at Mulberry Homestay in Ramnagar near Jim Corbett. Enjoy family suites, private kitchens, an indoor swimming pool and event spaces. Book direct.",
    h1: "Mulberry Homestay, Corbett — Family Stay Near Jim Corbett, Ramnagar",
    keywords:
      "Homestay in Ramnagar, Homestay near Jim Corbett National Park, Family homestay in Ramnagar, Homestay in Bailpokhra, Homestay with swimming pool in Jim Corbett, Family rooms with kitchen in Ramnagar",
    image: "/images/homestay-exterior.webp",
    robots: "index, follow",
    priority: "1.0",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Home",
  },
  "/suites": {
    title: "Family Rooms with Kitchen & Pool | Mulberry Homestay Ramnagar",
    description:
      "Compare 10 affordable rooms from ₹800 and 1 & 2 BHK family rooms with kitchen in Ramnagar near Jim Corbett, plus pool, party & conference spaces.",
    h1: "Rooms, Family BHK Suites & Homestay Services in Ramnagar",
    keywords:
      "Family rooms with kitchen in Ramnagar, 1 BHK and 2 BHK family suites Ramnagar, Homestay in Ramnagar, Homestay with swimming pool in Jim Corbett, Party and conference room Ramnagar",
    image: "/images/suite-deluxe.webp",
    robots: "index, follow",
    priority: "0.9",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Rooms & Services",
  },
  "/attractions": {
    title: "Places Near Bailpokhra & Jim Corbett | Mulberry Homestay",
    description:
      "Explore Jim Corbett National Park, Corbett Falls, Kaladhungi Museum, Garjiya Devi Temple, Naini Lake and Kainchi Dham from Mulberry Homestay Ramnagar.",
    h1: "Nearby Attractions & Routes from Bailpokhra, Ramnagar",
    keywords:
      "Homestay near Jim Corbett National Park, places near Bailpokhra Ramnagar, Kainchi Dham from Ramnagar, Corbett Falls, Garjiya Devi Temple, Naini Lake",
    image: "/images/hotel-exterior.webp",
    robots: "index, follow",
    priority: "0.9",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Explore Nearby",
  },
  "/experiences": {
    title: "Homestay with Swimming Pool & Safaris | Mulberry Homestay",
    description:
      "Enjoy a homestay with swimming pool in Jim Corbett, Dhikala & Bijrani safari gate access, lawn grounds & weekend stay packages in Bailpokhra, Ramnagar.",
    h1: "Jim Corbett Safari Gates, Indoor Pool & Estate Grounds",
    keywords:
      "Homestay with swimming pool in Jim Corbett, Homestay near Jim Corbett National Park, Dhikala Bijrani Jhirna safari stay, Bailpokhra Ramnagar retreat",
    image: "/images/swimming-pool.webp",
    robots: "index, follow",
    priority: "0.8",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Experiences",
  },
  "/dining": {
    title: "Self Kitchen & Home-Style Dining | Mulberry Homestay Ramnagar",
    description:
      "Savor daily Kumaoni home-style meals, early pre-safari breakfast boxes, or cook in a private kitchen inside our 1 & 2 BHK family rooms in Ramnagar.",
    h1: "Home-Style Dining, Weekly Menu & Guests Self Kitchen",
    keywords:
      "Family rooms with kitchen in Ramnagar, homestay with self kitchen Bailpokhra, home-style meals Jim Corbett, Mulberry Homestay weekly menu",
    image: "/images/dining-terrace.webp",
    robots: "index, follow",
    priority: "0.8",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Dining & Kitchen",
  },
  "/gallery": {
    title: "Photo Gallery: Rooms, Pool & Lawns | Mulberry Homestay",
    description:
      "Browse real photos of Mulberry Homestay in Bailpokhra, Ramnagar: 1 BHK & 2 BHK family suites, indoor swimming pool, self-kitchen, lawns & event halls.",
    h1: "Photo Gallery of Mulberry Homestay, Bailpokhra, Ramnagar",
    keywords:
      "Mulberry Homestay photos, Homestay in Bailpokhra gallery, Ramnagar rooms images, indoor swimming pool, Guests Self Kitchen photos",
    image: "/images/courtyard-parking.webp",
    robots: "index, follow",
    priority: "0.7",
    changefreq: "monthly",
    indexable: true,
    breadcrumb: "Gallery",
  },
  "/reserve": {
    title: "Quick Booking Enquiry | Mulberry Homestay Near Jim Corbett",
    description:
      "Send a 30-second booking enquiry for family homestay rooms in Ramnagar, indoor swimming pool, birthday, kitty party or conference hall. Book direct now.",
    h1: "Quick Booking Enquiry for Rooms, Pool & Event Spaces",
    keywords:
      "Family homestay in Ramnagar booking, Homestay near Jim Corbett National Park enquiry, swimming pool party hall booking Bailpokhra",
    image: "/images/event-party-hall.webp",
    robots: "index, follow",
    priority: "0.9",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Quick Enquiry",
  },
  "/concierge": {
    title: "Directions, Contact & FAQs | Mulberry Homestay Bailpokhra",
    description:
      "Get directions to Mulberry Homestay on Devi Mandir Road, Bail Pokhra, Ramnagar near Jim Corbett. Ask our AI concierge or WhatsApp +91 9410984384 today.",
    h1: "Directions, Contact (+91 9410984384) & Frequently Asked Questions",
    keywords:
      "Mulberry Homestay address contact, Homestay in Bailpokhra directions, Ramnagar homestay WhatsApp +91 9410984384, Jim Corbett FAQs",
    image: "/images/conference-room.webp",
    robots: "index, follow",
    priority: "0.7",
    changefreq: "monthly",
    indexable: true,
    breadcrumb: "Concierge",
  },
  "/feedback": {
    title: "Guest Feedback & Stay Reviews | Mulberry Homestay Ramnagar",
    description:
      "Share your verified stay experience, room cleanliness, hospitality and dining feedback for Mulberry Homestay in Bailpokhra, Ramnagar near Jim Corbett.",
    h1: "Guest Feedback & Verified Stay Impressions",
    keywords:
      "Mulberry Homestay reviews, Homestay in Bailpokhra feedback, Family homestay in Ramnagar guest experience",
    image: "/images/homestay-exterior.webp",
    robots: "index, follow",
    priority: "0.7",
    changefreq: "monthly",
    indexable: true,
    breadcrumb: "Guest Feedback",
  },
  "/guide": {
    title: "Ramnagar & Jim Corbett Travel Guide | Mulberry Homestay",
    description:
      "Explore local travel guides for Jim Corbett safari gates, family rooms with kitchen in Ramnagar, Kainchi Dham and Naini Lake trips from Bailpokhra.",
    h1: "Ramnagar, Bailpokhra & Jim Corbett Travel Guides",
    keywords:
      "Jim Corbett travel guide, Homestay in Ramnagar itinerary, Bailpokhra stay tips, Kainchi Dham Naini Lake route",
    image: "/images/homestay-exterior.webp",
    robots: "index, follow",
    priority: "0.8",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Travel Guide",
  },
  "/404": {
    title: "Page Not Found (404) | Mulberry Homestays",
    description: "Requested page was not found on Mulberry Homestays.",
    h1: "Page Not Found",
    image: "/images/homestay-exterior.webp",
    robots: "noindex, nofollow",
    indexable: false,
    breadcrumb: "Not Found",
  },
  "/admin": {
    title: "Operations Console | Mulberry Homestays",
    description: "Private staff and owner operations portal for Mulberry Homestays.",
    h1: "Operations Console",
    image: "/images/homestay-exterior.webp",
    robots: "noindex, nofollow",
    indexable: false,
    breadcrumb: "Staff Portal",
  },
};

export function getRouteSeo(pathname = "/") {
  const clean = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (clean.startsWith("/guide/")) {
    const slug = clean.slice("/guide/".length);
    const article = getGuideBySlug(slug);
    if (article) {
      return {
        title: article.seoTitle || article.title,
        description: article.metaDescription || article.excerpt,
        keywords: article.keywords,
        image: article.image,
        robots: "index, follow",
        priority: "0.75",
        changefreq: "monthly",
        indexable: true,
        breadcrumb: article.title,
        isArticle: true,
        article,
      };
    }
    return ROUTE_SEO["/404"];
  }
  return ROUTE_SEO[clean] || ROUTE_SEO["/404"];
}

export function getAllIndexableEntries() {
  const staticEntries = Object.entries(ROUTE_SEO)
    .filter(([, meta]) => meta.indexable)
    .map(([routePath, meta]) => ({ routePath, meta }));

  const guideEntries = TRAVEL_GUIDES.map((article) => ({
    routePath: `/guide/${article.slug}`,
    meta: getRouteSeo(`/guide/${article.slug}`),
  }));

  return [...staticEntries, ...guideEntries];
}

export function buildStructuredData(siteUrl, pathname = "/") {
  const cleanPath = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const route = getRouteSeo(cleanPath);
  const homeUrl = getCanonicalUrl(siteUrl, "/");
  const canonicalUrl = getCanonicalUrl(siteUrl, cleanPath);

  if (route.indexable === false) {
    return null;
  }

  const postalAddress = {
    "@type": "PostalAddress",
    streetAddress: PROPERTY_SEO.streetAddress,
    addressLocality: PROPERTY_SEO.addressLocality,
    addressRegion: PROPERTY_SEO.addressRegion,
    postalCode: PROPERTY_SEO.postalCode,
    addressCountry: PROPERTY_SEO.addressCountry,
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: PROPERTY_SEO.name,
    alternateName: PROPERTY_SEO.legalName,
    url: homeUrl,
    logo: `${siteUrl}/logo.svg`,
    email: PROPERTY_SEO.email,
    telephone: PROPERTY_SEO.telephone,
    address: postalAddress,
    sameAs: [PROPERTY_SEO.googleMapsUrl],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: PROPERTY_SEO.telephone,
      email: PROPERTY_SEO.email,
      contactType: "reservations",
      availableLanguage: ["English", "Hindi"],
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: homeUrl,
    name: PROPERTY_SEO.name,
    description: ROUTE_SEO["/"].description,
    inLanguage: "en-IN",
    publisher: { "@id": `${siteUrl}/#organization` },
  };

  const lodgingSchema = {
    "@context": "https://schema.org",
    "@type": ["Hotel", "LodgingBusiness", "LocalBusiness"],
    "@id": `${siteUrl}/#lodging`,
    name: PROPERTY_SEO.name,
    alternateName: PROPERTY_SEO.legalName,
    url: homeUrl,
    mainEntityOfPage: homeUrl,
    logo: `${siteUrl}/logo.svg`,
    parentOrganization: { "@id": `${siteUrl}/#organization` },
    image: [
      `${siteUrl}/images/homestay-exterior.webp`,
      `${siteUrl}/images/suite-deluxe.webp`,
      `${siteUrl}/images/swimming-pool.webp`,
      `${siteUrl}/images/dining-terrace.webp`,
      `${siteUrl}/images/conference-room.webp`,
    ],
    description: ROUTE_SEO["/"].description,
    telephone: PROPERTY_SEO.telephone,
    email: PROPERTY_SEO.email,
    priceRange: PROPERTY_SEO.priceRange,
    currenciesAccepted: "INR",
    paymentAccepted: "Cash, UPI, Card, Bank Transfer",
    numberOfRooms: PROPERTY_SEO.numberOfRooms,
    checkinTime: "10:00",
    checkoutTime: "11:00",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "00:00",
        closes: "23:59",
      },
    ],
    knowsLanguage: ["English", "Hindi"],
    hasMap: PROPERTY_SEO.googleMapsUrl,
    address: postalAddress,
    areaServed: [
      "Ramnagar",
      "Bail Pokhra",
      "Jim Corbett National Park",
      "Kaladhungi",
      "Nainital",
    ],
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: "1 BHK & 2 BHK Family Suites with Self Kitchen", value: true },
      { "@type": "LocationFeatureSpecification", name: "AC and Non-AC Rooms", value: true },
      { "@type": "LocationFeatureSpecification", name: "Indoor Swimming Pool (On Demand)", value: true },
      { "@type": "LocationFeatureSpecification", name: "Birthday Party, Kitty Party & Event Halls", value: true },
      { "@type": "LocationFeatureSpecification", name: "Conference Room", value: true },
      { "@type": "LocationFeatureSpecification", name: "Wi-Fi Available", value: true },
      { "@type": "LocationFeatureSpecification", name: "Gated On-Site Parking", value: true },
      { "@type": "LocationFeatureSpecification", name: "Home-Style Daily Meals", value: true },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Room Tariffs & Homestay Services (Inclusive of Applicable Taxes)",
      itemListElement: [
        ...VERIFIED_TARIFF_OFFERS.map((offer) => ({
          "@type": "Offer",
          priceCurrency: "INR",
          price: String(offer.price),
          itemOffered: {
            "@type": "HotelRoom",
            name: offer.name,
          },
        })),
        ...VERIFIED_SERVICE_OFFERS.map((offer) => ({
          "@type": "Offer",
          priceCurrency: "INR",
          price: String(offer.price),
          itemOffered: {
            "@type": "Service",
            name: offer.name,
          },
        })),
      ],
    },
  };

  const schemas = [organizationSchema, websiteSchema, lodgingSchema];

  if (cleanPath === "/" || cleanPath === "/concierge") {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: LOCAL_FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    });
  }

  if (route.isArticle && route.article) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: route.article.title,
      description: route.description,
      image: `${siteUrl}${route.article.image}`,
      datePublished: route.article.publishedAt,
      dateModified: route.article.publishedAt,
      mainEntityOfPage: canonicalUrl,
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
    });

    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: homeUrl },
        { "@type": "ListItem", position: 2, name: "Travel Guide", item: `${siteUrl}/guide` },
        { "@type": "ListItem", position: 3, name: route.article.title, item: canonicalUrl },
      ],
    });
  } else if (cleanPath !== "/" && route.breadcrumb) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: homeUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: route.breadcrumb,
          item: canonicalUrl,
        },
      ],
    });
  }

  return schemas;
}
