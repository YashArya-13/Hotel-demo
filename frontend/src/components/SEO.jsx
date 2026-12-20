import { useEffect } from "react";
import {
  getConfiguredSiteUrl,
  getRouteSeo,
  buildStructuredData,
} from "../config/seoConfig";
import { trackPageView } from "../utils/analytics";

function upsertMetaTag(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export default function SEO({
  pathname = "/",
  title,
  description,
  keywords,
  image,
  robots,
  noindex = false,
}) {
  useEffect(() => {
    const cleanPath =
      pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
    const siteUrl = getConfiguredSiteUrl();
    const defaults = getRouteSeo(cleanPath);

    const finalTitle = title || defaults.title;
    const finalDescription = description || defaults.description;
    const finalKeywords = keywords || defaults.keywords || "";
    const finalImagePath = image || defaults.image || "/images/homestay-exterior.webp";
    const finalImageUrl = finalImagePath.startsWith("http")
      ? finalImagePath
      : `${siteUrl}${finalImagePath}`;
    const finalRobots = noindex ? "noindex, nofollow" : robots || defaults.robots || "index, follow";
    const canonicalUrl = noindex
      ? ""
      : `${siteUrl}${cleanPath === "/" ? "" : cleanPath}`;

    document.title = finalTitle;

    upsertMetaTag("name", "description", finalDescription);
    upsertMetaTag("name", "keywords", finalKeywords);
    upsertMetaTag("name", "robots", finalRobots);
    upsertMetaTag("name", "googlebot", finalRobots);
    if (noindex) {
      upsertMetaTag("http-equiv", "Cache-Control", "no-store, no-cache, must-revalidate");
      upsertMetaTag("http-equiv", "Pragma", "no-cache");
    } else {
      upsertMetaTag("http-equiv", "Cache-Control", "");
      upsertMetaTag("http-equiv", "Pragma", "");
    }

    const searchConsoleToken = (import.meta.env.VITE_GOOGLE_SITE_VERIFICATION || "").trim();
    if (searchConsoleToken) {
      upsertMetaTag("name", "google-site-verification", searchConsoleToken);
    }

    upsertCanonical(canonicalUrl);

    // Open Graph
    upsertMetaTag("property", "og:type", defaults.isArticle ? "article" : "website");
    upsertMetaTag("property", "og:site_name", "Mulberry Homestay, Corbett");
    upsertMetaTag("property", "og:locale", "en_IN");
    upsertMetaTag("property", "og:title", finalTitle);
    upsertMetaTag("property", "og:description", finalDescription);
    upsertMetaTag("property", "og:url", canonicalUrl || siteUrl);
    upsertMetaTag("property", "og:image", finalImageUrl);
    upsertMetaTag("property", "og:image:alt", finalTitle);

    // Twitter Card
    upsertMetaTag("name", "twitter:card", "summary_large_image");
    upsertMetaTag("name", "twitter:title", finalTitle);
    upsertMetaTag("name", "twitter:description", finalDescription);
    upsertMetaTag("name", "twitter:image", finalImageUrl);

    // Structured Data (JSON-LD)
    const oldLd = document.head.querySelectorAll('script[data-mulberry-ld="true"]');
    oldLd.forEach((node) => node.remove());

    if (!noindex) {
      const schemas = buildStructuredData(siteUrl, cleanPath);
      if (Array.isArray(schemas)) {
        schemas.forEach((schemaObj) => {
          const script = document.createElement("script");
          script.type = "application/ld+json";
          script.setAttribute("data-mulberry-ld", "true");
          script.textContent = JSON.stringify(schemaObj);
          document.head.appendChild(script);
        });
      }
      trackPageView(cleanPath, finalTitle);
    }
  }, [pathname, title, description, keywords, image, robots, noindex]);

  return null;
}
