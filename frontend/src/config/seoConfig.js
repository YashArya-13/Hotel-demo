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

export const ROUTE_SEO = {
  "/": {
    title: "Mulberry Homestay, Corbett | Family Homestay in Bailpokhra, Ramnagar",
    description:
      "Mulberry Homestay, Corbett on Devi Mandir Road, Bail Pokhra, Ramnagar — family homestay near Jim Corbett with 1 BHK & 2 BHK self-kitchen suites, affordable rooms (₹800+), indoor swimming pool & party halls.",
    keywords:
      "Homestay in Ramnagar, Homestay near Jim Corbett, Family homestay in Ramnagar, Homestay in Bailpokhra, Homestay with swimming pool in Ramnagar, Family suites with kitchen near Jim Corbett, Affordable accommodation in Ramnagar, Birthday party and event venues in Ramnagar",
    image: "/images/homestay-exterior.webp",
    robots: "index, follow",
    priority: "1.0",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Home",
  },
  "/suites": {
    title: "1 BHK & 2 BHK Family Suites, Affordable Rooms & Event Venues | Mulberry Homestay Ramnagar",
    description:
      "Compare affordable accommodation in Ramnagar from ₹800/night and 1 BHK & 2 BHK family suites with kitchen near Jim Corbett, plus indoor swimming pool (₹150), birthday setup, kitty party & conference halls.",
    keywords:
      "1 BHK and 2 BHK family suites Ramnagar, Family suites with kitchen near Jim Corbett, Affordable accommodation in Ramnagar, Birthday party and event venues in Ramnagar, Homestay with swimming pool in Ramnagar",
    image: "/images/suite-deluxe.webp",
    robots: "index, follow",
    priority: "0.9",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Rooms & Services",
  },
  "/attractions": {
    title: "Explore Nearby | Kainchi Dham, Jim Corbett Reserve & Naini Lake from Mulberry Homestay",
    description:
      "Discover nearby Uttarakhand attractions departing from Mulberry Homestay on Devi Mandir Road, Bail Pokhra: Jim Corbett Tiger Reserve, Corbett Falls, Jim Corbett Museum Kaladhungi, Garjiya Devi Temple, Naini Lake & Kainchi Dham.",
    keywords:
      "places near Bailpokhra Ramnagar, Kainchi Dham from Ramnagar, Jim Corbett Museum Kaladhungi, Corbett Falls, Garjiya Devi Temple, Naini Lake day trip",
    image: "/images/hotel-exterior.webp",
    robots: "index, follow",
    priority: "0.9",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Explore Nearby",
  },
  "/experiences": {
    title: "Corbett Safaris, Swimming Pool & Grounds | Mulberry Homestay Uttarakhand",
    description:
      "Explore Jim Corbett Tiger Reserve safari gates (Dhikala, Bijrani, Jhirna, Durga Devi), indoor swimming pool access, fairy-lit veranda dining, and retreat packages in Ramnagar.",
    keywords:
      "Jim Corbett safari stay Ramnagar, Dhikala Bijrani Jhirna homestay, Mulberry Homestay swimming pool, Bailpokhra retreat",
    image: "/images/swimming-pool.webp",
    robots: "index, follow",
    priority: "0.8",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Experiences",
  },
  "/dining": {
    title: "Dining, Guests Self Kitchen & Weekly Menu | Mulberry Homestay Ramnagar",
    description:
      "Enjoy fresh Monday-to-Sunday home-style Kumaoni and North Indian meals, early pre-safari breakfast boxes, or cook in our modular Guests Self Kitchen inside Family BHK suites.",
    keywords:
      "homestay with self kitchen Ramnagar, Kumaoni meals Jim Corbett, Mulberry Homestay weekly menu, family kitchen stay Uttarakhand",
    image: "/images/dining-terrace.webp",
    robots: "index, follow",
    priority: "0.8",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Dining & Kitchen",
  },
  "/gallery": {
    title: "Photo Gallery | Rooms, Pool, Self Kitchen & Lawn at Mulberry Homestay",
    description:
      "Browse authentic photographs of Mulberry Homestay exterior lawns, gated courtyard parking, 1 BHK & 2 BHK family suites, AC/Non-AC rooms, indoor pool, conference hall, and modular self kitchen.",
    keywords:
      "Mulberry Homestay photos, Bailpokhra homestay gallery, Ramnagar rooms images, Guests Self Kitchen photos",
    image: "/images/courtyard-parking.webp",
    robots: "index, follow",
    priority: "0.7",
    changefreq: "monthly",
    indexable: true,
    breadcrumb: "Gallery",
  },
  "/reserve": {
    title: "Quick Booking Enquiry | Rooms & Event Services at Mulberry Homestays",
    description:
      "Send a 30-second booking enquiry for Room/Family Stay (1 BHK & 2 BHK), Swimming Pool, Birthday Celebration, Kitty Party, Party Hall, or Conference Hall at Mulberry Homestays in Bailpokhra, Ramnagar.",
    keywords:
      "book Mulberry Homestays Ramnagar, quick room enquiry Jim Corbett, party hall booking Ramnagar, swimming pool enquiry Bailpokhra",
    image: "/images/event-party-hall.webp",
    robots: "index, follow",
    priority: "0.9",
    changefreq: "weekly",
    indexable: true,
    breadcrumb: "Quick Enquiry",
  },
  "/concierge": {
    title: "Concierge, Google Maps Directions & FAQs | Mulberry Homestay Ramnagar",
    description:
      "Plan your journey to Mulberry Homestay, Devi Mandir Road, Bail Pokhra, Ramnagar, Uttarakhand 263140. Get route guidance, safari permit help, and instant owner WhatsApp support.",
    keywords:
      "Mulberry Homestay address, how to reach Bailpokhra Ramnagar, Jim Corbett stay FAQs, Mulberry Homestay contact number",
    image: "/images/conference-room.webp",
    robots: "index, follow",
    priority: "0.7",
    changefreq: "monthly",
    indexable: true,
    breadcrumb: "Concierge",
  },
  "/feedback": {
    title: "Guest Feedback & Stay Reviews | Mulberry Homestays Ramnagar",
    description:
      "Share your verified stay experience, room cleanliness, hospitality, and dining feedback for Mulberry Homestays in Bailpokhra, Ramnagar near Jim Corbett.",
    keywords:
      "Mulberry Homestays reviews, Bailpokhra Ramnagar guest feedback, verified Corbett homestay reviews",
    image: "/images/homestay-exterior.webp",
    robots: "index, follow",
    priority: "0.7",
    changefreq: "monthly",
    indexable: true,
    breadcrumb: "Guest Feedback",
  },
  "/guide": {
    title: "Ramnagar & Jim Corbett Travel Guide | Mulberry Homestays Bailpokhra",
    description:
      "Practical travel itineraries for Jim Corbett National Park safari gates, family 1 & 2 BHK self-kitchen stays, Kainchi Dham & Naini Lake trips, and group retreats from Bailpokhra, Ramnagar.",
    keywords:
      "Jim Corbett travel blog, Ramnagar itinerary guide, Bailpokhra stay tips, Kainchi Dham Nainital route from Ramnagar",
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
    image: "/images/homestay-exterior.webp",
    robots: "noindex, nofollow",
    indexable: false,
    breadcrumb: "Not Found",
  },
  "/admin": {
    title: "Operations Console | Mulberry Homestays",
    description: "Private staff and owner operations portal for Mulberry Homestays.",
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
  const canonicalUrl = `${siteUrl}${cleanPath === "/" ? "" : cleanPath}`;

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
    url: siteUrl,
    logo: `${siteUrl}/logo.svg`,
    email: PROPERTY_SEO.email,
    telephone: PROPERTY_SEO.telephone,
    address: postalAddress,
    sameAs: [PROPERTY_SEO.googleMapsUrl],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: PROPERTY_SEO.telephone,
      contactType: "reservations",
      availableLanguage: ["English", "Hindi"],
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: PROPERTY_SEO.name,
    inLanguage: "en-IN",
    publisher: { "@id": `${siteUrl}/#organization` },
  };

  const lodgingSchema = {
    "@context": "https://schema.org",
    "@type": ["LodgingBusiness", "Hotel"],
    "@id": `${siteUrl}/#lodging`,
    name: PROPERTY_SEO.name,
    alternateName: PROPERTY_SEO.legalName,
    url: siteUrl,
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
    numberOfRooms: PROPERTY_SEO.numberOfRooms,
    checkinTime: "10:00",
    checkoutTime: "11:00",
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
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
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
          item: siteUrl,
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
