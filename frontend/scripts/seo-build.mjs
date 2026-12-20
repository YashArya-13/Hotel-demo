import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_SITE_URL,
  normalizeSiteUrl,
  PROPERTY_SEO,
  ROUTE_SEO,
  getAllIndexableEntries,
  buildStructuredData,
} from "../src/config/seoConfig.js";
import { TRAVEL_GUIDES } from "../src/data/travelGuides.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(FRONTEND_DIR, "dist");
const PUBLIC_DIR = path.join(FRONTEND_DIR, "public");

function loadDotEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    result[key] = val;
  }
  return result;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function findPrimaryLatinFontPreloads() {
  const assetsDir = path.join(DIST_DIR, "assets");
  if (!fs.existsSync(assetsDir)) return [];
  const files = fs.readdirSync(assetsDir);
  const targets = [
    /^lora-latin-wght-normal-.*\.woff2$/,
    /^lora-latin-wght-italic-.*\.woff2$/,
    /^plus-jakarta-sans-latin-wght-normal-.*\.woff2$/,
  ];
  return targets
    .map((rx) => files.find((f) => rx.test(f)))
    .filter(Boolean)
    .map((f) => `/assets/${f}`);
}

function buildPrerenderHeadTags(siteUrl, routePath, meta, verificationCode, fontPreloads = []) {
  const canonicalUrl = meta.indexable
    ? `${siteUrl}${routePath === "/" ? "" : routePath}`
    : "";
  const imageUrl = meta.image?.startsWith("http")
    ? meta.image
    : `${siteUrl}${meta.image || "/images/homestay-exterior.webp"}`;

  const lines = [
    `<title>${escapeHtml(meta.title)}</title>`,
    ...fontPreloads.map(
      (href) => `<link rel="preload" as="font" type="font/woff2" href="${escapeHtml(href)}" crossorigin />`
    ),
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    meta.keywords ? `<meta name="keywords" content="${escapeHtml(meta.keywords)}" />` : "",
    `<meta name="robots" content="${escapeHtml(meta.robots || "index, follow")}" />`,
    `<meta name="googlebot" content="${escapeHtml(meta.robots || "index, follow")}" />`,
    verificationCode
      ? `<meta name="google-site-verification" content="${escapeHtml(verificationCode)}" />`
      : "",
    canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : "",
    `<meta property="og:type" content="${meta.isArticle ? "article" : "website"}" />`,
    `<meta property="og:site_name" content="${escapeHtml(PROPERTY_SEO.name)}" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl || siteUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  ].filter(Boolean);

  if (meta.indexable) {
    const schemas = buildStructuredData(siteUrl, routePath);
    if (Array.isArray(schemas)) {
      for (const s of schemas) {
        lines.push(
          `<script type="application/ld+json" data-mulberry-ld="true">${JSON.stringify(s)}</script>`
        );
      }
    }
  }

  return lines.join("\n    ");
}

function buildStaticSemanticShell(meta) {
  if (!meta.indexable) {
    return `<div id="root"></div>`;
  }
  const navLinks = getAllIndexableEntries()
    .filter(({ routePath }) => !routePath.startsWith("/guide/"))
    .map(({ routePath, meta: cfg }) => `<a href="${routePath}">${escapeHtml(cfg.breadcrumb)}</a>`)
    .join(" · ");

  return `<div id="root"><main style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;"><h1>${escapeHtml(
    meta.title
  )}</h1><p>${escapeHtml(meta.description)}</p><p>${escapeHtml(
    `${PROPERTY_SEO.name}, ${PROPERTY_SEO.streetAddress}, ${PROPERTY_SEO.addressLocality}, ${PROPERTY_SEO.addressRegion} ${PROPERTY_SEO.postalCode}`
  )}</p><nav aria-label="Primary">${navLinks}</nav></main></div>`;
}

function injectRouteHtml(templateHtml, siteUrl, routePath, meta, verificationCode, fontPreloads = []) {
  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, "");
  html = html.replace(/<meta\s+name="description"[\s\S]*?\/>/i, "");
  html = html.replace(/<meta\s+name="robots"[\s\S]*?\/>/i, "");
  html = html.replace(/<meta\s+property="og:type"[\s\S]*?\/>/i, "");
  html = html.replace(/<meta\s+property="og:site_name"[\s\S]*?\/>/i, "");
  html = html.replace(/<meta\s+name="twitter:card"[\s\S]*?\/>/i, "");

  const headTags = buildPrerenderHeadTags(siteUrl, routePath, meta, verificationCode, fontPreloads);
  html = html.replace("</head>", `    ${headTags}\n  </head>`);
  html = html.replace('<div id="root"></div>', buildStaticSemanticShell(meta));

  return html;
}

function buildLlmsTxt(siteUrl) {
  const guideLines = TRAVEL_GUIDES.map(
    (g) => `- [${g.title}](${siteUrl}/guide/${g.slug}): ${g.excerpt}`
  ).join("\n");

  return `# ${PROPERTY_SEO.name}

> Calm 10-room homestay property on Devi Mandir Road, Bail Pokhra, Ramnagar, Nainital District, Uttarakhand 263140, India — approximately 16.9 km from the Jim Corbett Tiger Reserve office.

## Key Property Details

- **Location:** ${PROPERTY_SEO.streetAddress}, ${PROPERTY_SEO.addressLocality}, ${PROPERTY_SEO.addressRegion} ${PROPERTY_SEO.postalCode}, India
- **Contact Phone / WhatsApp:** ${PROPERTY_SEO.telephone.replace("+91-", "+91 ")}
- **Email:** ${PROPERTY_SEO.email}
- **Google Maps Pin:** ${PROPERTY_SEO.googleMapsUrl}
- **Inventory:** 10 rooms across 6 nightly tariff options (₹800 to ₹7,000 per night)

## Accommodation Tariffs

- Family Room (1 BHK) with Hall & Guests Self Kitchen: ₹4,500 / night (up to 4 guests)
- Family Room (2 BHK) with Large Hall & Guests Self Kitchen: ₹7,000 / night (up to 6 guests)
- Single Room (with A.C.): ₹4,000 / night (up to 2 guests)
- Single Room (without A.C.): ₹3,000 / night (up to 2 guests)
- Single Room (Basic): ₹2,000 / night (up to 2 guests)
- Single Bed in Room (Sharing Basis): ₹800 / night (1 guest)

## Homestay Services (Bookable Separately or With Rooms)

- Swimming Pool Access (On Demand): ₹150 / person
- Party Room (up to 10 families): ₹3,000
- Kitty Party (up to 10 families): ₹3,000
- Birthday Celebration Setup (up to 15 persons): ₹2,500
- Conference Room (up to 10 persons): ₹5,000

## Nearby Attractions (Estimated Road Distance & Driving Time from Homestay)

- Corbett Falls: est. 10.2 km (approx. 11 minutes)
- Jim Corbett Museum, Kaladhungi: est. 13.7 km (approx. 17 minutes)
- Jim Corbett Tiger Reserve Office: est. 16.9 km (approx. 24 minutes)
- Garjiya Devi Temple: est. 29.8 km (approx. 49 minutes)
- Nainital / Naini Lake: est. 46.2 km (approx. 1 hour 19 minutes)
- Kainchi Dham: est. 63.6 km (approx. 1 hour 58 minutes)

## Public Pages

- [Home](${siteUrl}/): Overview of rooms, homestay services, nearby safaris, and property highlights.
- [Rooms & Services](${siteUrl}/suites): Detailed 10-room tariff options, amenities, and event facility charges.
- [Explore Nearby](${siteUrl}/attractions): Curated nearby destinations with route map and Google Maps directions.
- [Experiences & Safaris](${siteUrl}/experiences): Jim Corbett safari gates, grounds map, and stay packages.
- [Dining & Kitchen](${siteUrl}/dining): Weekly Monday–Sunday home-style menu and Guests Self Kitchen overview.
- [Photo Gallery](${siteUrl}/gallery): Property photographs organized by rooms, self-kitchen, pool, events, and exterior.
- [Quick Booking Enquiry](${siteUrl}/reserve): Send a fast booking enquiry for Room/Family Stay, Swimming Pool, Birthday Celebration, Kitty Party, Party Hall, or Conference Hall.
- [Concierge & FAQs](${siteUrl}/concierge): Interactive concierge, FAQs, and arrival directions.
- [Ramnagar & Corbett Travel Guide](${siteUrl}/guide): Safari gate planning, family BHK self-kitchen tips, and Kainchi Dham road trip itineraries.

## Travel Guide Articles

${guideLines}
`;
}

function buildArdManifest(siteUrl) {
  let publisherHost = "www.mulberrycorbetthomestay.com";
  try {
    publisherHost = new URL(siteUrl).hostname;
  } catch {
    // Fallback cleanly
  }

  return {
    specVersion: "1.0",
    entries: [
      {
        identifier: `urn:air:${publisherHost}:docs:llms-overview`,
        displayName: "Mulberry Homestay Concierge & Property Guide",
        type: 'text/markdown; profile="urn:air:agent-skills"',
        url: `${siteUrl}/llms.txt`,
        description:
          "Verified accommodation tariffs, 10-room inventory, homestay services, weekly dining menu, nearby Uttarakhand attractions, and contact links for Mulberry Homestay.",
        representativeQueries: [
          "What are the room tariffs and family BHK rates at Mulberry Homestay?",
          "How far is Mulberry Homestay from Jim Corbett National Park and Kainchi Dham?",
          "Can I book the swimming pool, party hall, or conference room separately?",
        ],
      },
    ],
  };
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`dist directory not found at ${DIST_DIR}. Run vite build first.`);
  }

  const dotEnv = {
    ...loadDotEnv(path.join(FRONTEND_DIR, ".env")),
    ...loadDotEnv(path.join(FRONTEND_DIR, ".env.production")),
  };
  const siteUrl = normalizeSiteUrl(
    process.env.VITE_SITE_URL || dotEnv.VITE_SITE_URL || DEFAULT_SITE_URL
  );
  const verificationCode = (
    process.env.VITE_GOOGLE_SITE_VERIFICATION ||
    dotEnv.VITE_GOOGLE_SITE_VERIFICATION ||
    ""
  ).trim();

  const templatePath = path.join(DIST_DIR, "index.html");
  const templateHtml = fs.readFileSync(templatePath, "utf8");
  const todayIso = new Date().toISOString().slice(0, 10);
  const fontPreloads = findPrimaryLatinFontPreloads();

  const sitemapEntries = [];
  const allEntries = [
    ...Object.entries(ROUTE_SEO).map(([routePath, meta]) => ({ routePath, meta })),
    ...getAllIndexableEntries().filter(({ routePath }) => routePath.startsWith("/guide/")),
  ];

  for (const { routePath, meta } of allEntries) {
    const renderedHtml = injectRouteHtml(
      templateHtml,
      siteUrl,
      routePath,
      meta,
      verificationCode,
      fontPreloads
    );

    if (routePath === "/") {
      fs.writeFileSync(templatePath, renderedHtml, "utf8");
    } else if (routePath === "/404") {
      fs.writeFileSync(path.join(DIST_DIR, "404.html"), renderedHtml, "utf8");
    } else {
      const slug = routePath.replace(/^\/+/, "");
      const htmlFilePath = path.join(DIST_DIR, `${slug}.html`);
      fs.mkdirSync(path.dirname(htmlFilePath), { recursive: true });
      fs.writeFileSync(htmlFilePath, renderedHtml, "utf8");
      const subDir = path.join(DIST_DIR, slug);
      fs.mkdirSync(subDir, { recursive: true });
      fs.writeFileSync(path.join(subDir, "index.html"), renderedHtml, "utf8");
    }

    if (meta.indexable) {
      const loc = `${siteUrl}${routePath === "/" ? "" : routePath}`;
      sitemapEntries.push(
        `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>${meta.changefreq || "weekly"}</changefreq>\n    <priority>${meta.priority || "0.8"}</priority>\n  </url>`
      );
    }
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join("\n")}\n</urlset>\n`;
  const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\nAgentmap: ${siteUrl}/.well-known/ard.json\n`;
  const llmsTxt = buildLlmsTxt(siteUrl);
  const ardJson = JSON.stringify(buildArdManifest(siteUrl), null, 2) + "\n";

  // Write to both dist/ and public/ so Vite dev server AND Vercel CDN serve them natively
  for (const baseDir of [DIST_DIR, PUBLIC_DIR]) {
    fs.writeFileSync(path.join(baseDir, "sitemap.xml"), sitemapXml, "utf8");
    fs.writeFileSync(path.join(baseDir, "robots.txt"), robotsTxt, "utf8");
    fs.writeFileSync(path.join(baseDir, "llms.txt"), llmsTxt, "utf8");
    const wellKnownDir = path.join(baseDir, ".well-known");
    fs.mkdirSync(wellKnownDir, { recursive: true });
    fs.writeFileSync(path.join(wellKnownDir, "ard.json"), ardJson, "utf8");
  }

  console.log(
    `[seo-build] Generated ${allEntries.length} prerendered routes (incl. 404.html & travel guides), sitemap.xml (${sitemapEntries.length} URLs), robots.txt, llms.txt, and /.well-known/ard.json for ${siteUrl}`
  );
}

main();
