import React, { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock, MapPin } from "lucide-react";
import { Link } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import { TRAVEL_GUIDES, getGuideBySlug } from "../data/travelGuides";
import { HOTEL_INFO } from "../services/hotelService";
import { getCardImageProps } from "../utils/responsiveImage";

export default function GuidePage({ slug = "" }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const activeArticle = slug ? getGuideBySlug(slug) : null;

  if (activeArticle) {
    const related = TRAVEL_GUIDES.filter((g) => g.slug !== activeArticle.slug).slice(0, 3);

    return (
      <div className="bg-linen">
        <PageHeader
          eyebrow={`Travel Guide · ${activeArticle.category}`}
          title={activeArticle.title}
          subtitle={`${activeArticle.readingTime} · Updated ${activeArticle.publishedAt} · ${HOTEL_INFO.name}`}
        />

        <article className="section-pad pt-4">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-lg-9">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
                  <Link to="/guide" className="btn-stone-outline py-1 px-3">
                    <ArrowLeft size={14} /> All Travel Guides
                  </Link>
                  <div className="d-flex align-items-center gap-3 x-small text-muted-stone">
                    <span className="d-inline-flex align-items-center gap-1">
                      <Calendar size={13} aria-hidden="true" /> {activeArticle.publishedAt}
                    </span>
                    <span className="d-inline-flex align-items-center gap-1">
                      <Clock size={13} aria-hidden="true" /> {activeArticle.readingTime}
                    </span>
                    <span className="d-inline-flex align-items-center gap-1">
                      <MapPin size={13} aria-hidden="true" /> Bailpokhra, Ramnagar
                    </span>
                  </div>
                </div>

                <figure
                  className="rounded overflow-hidden border mb-4 bg-paper"
                  style={{ borderColor: "var(--line)", aspectRatio: "16 / 9" }}
                >
                  <img
                    src={activeArticle.image}
                    alt={activeArticle.imageAlt}
                    width="1200"
                    height="675"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="eager"
                    decoding="async"
                  />
                </figure>

                <div
                  className="p-4 p-md-5 rounded border bg-paper"
                  style={{ borderColor: "var(--line)" }}
                >
                  <p className="lead font-serif text-ink mb-4" style={{ lineHeight: 1.65 }}>
                    {activeArticle.excerpt}
                  </p>

                  {activeArticle.sections.map((sec) => (
                    <section key={sec.heading} className="mb-4 pb-2">
                      <h2 className="font-serif fs-3 text-ink mb-2">{sec.heading}</h2>
                      {sec.paragraphs.map((p, idx) => (
                        <p key={idx} className="text-secondary-stone mb-3" style={{ lineHeight: 1.75 }}>
                          {p}
                        </p>
                      ))}
                      {Array.isArray(sec.bullets) && sec.bullets.length > 0 && (
                        <ul className="d-flex flex-column gap-2 text-secondary-stone ps-3 mb-2">
                          {sec.bullets.map((item) => (
                            <li key={item} style={{ lineHeight: 1.65 }}>
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}

                  <div
                    className="p-4 rounded border mt-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3"
                    style={{ backgroundColor: "var(--bg-sand)", borderColor: "var(--line)" }}
                  >
                    <div>
                      <div className="x-small text-uppercase tracking-wide fw-bold text-accent mb-1">
                        Plan Your Visit
                      </div>
                      <p className="small text-secondary-stone mb-0">
                        Send a 30-second booking enquiry online with automatic owner email confirmation or message directly on WhatsApp (+91 9410984384).
                      </p>
                    </div>
                    <div className="d-flex flex-wrap gap-2 flex-shrink-0">
                      <Link to={activeArticle.cta.to} className="btn-stone-outline">
                        {activeArticle.cta.label}
                      </Link>
                      <Link to="/reserve" className="btn-espresso">
                        Reserve Stay <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {related.length > 0 && (
              <div className="mt-5 pt-4 border-top" style={{ borderColor: "var(--line)" }}>
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <h2 className="font-serif fs-3 text-ink mb-0">More Jim Corbett &amp; Ramnagar Guides</h2>
                  <Link to="/guide" className="x-small fw-bold text-accent text-decoration-none">
                    View All <ArrowRight size={13} />
                  </Link>
                </div>
                <div className="row g-4">
                  {related.map((post) => (
                    <div key={post.slug} className="col-md-4">
                      <Link
                        to={`/guide/${post.slug}`}
                        className="soneva-card h-100 d-flex flex-column text-decoration-none"
                      >
                        <div className="soneva-media">
                          <img src={post.image} alt={post.imageAlt} loading="lazy" decoding="async" />
                          <span className="soneva-tag">{post.category}</span>
                        </div>
                        <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                          <div>
                            <div className="x-small text-muted-stone mb-1">{post.readingTime}</div>
                            <h3 className="font-serif fs-5 text-ink mb-2">{post.title}</h3>
                          </div>
                          <span className="x-small fw-bold text-accent d-inline-flex align-items-center gap-1">
                            Read Guide <ArrowRight size={13} />
                          </span>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    );
  }

  const categories = ["All", ...Array.from(new Set(TRAVEL_GUIDES.map((g) => g.category)))];
  const visibleGuides =
    selectedCategory === "All"
      ? TRAVEL_GUIDES
      : TRAVEL_GUIDES.filter((g) => g.category === selectedCategory);

  return (
    <div className="bg-linen">
      <PageHeader
        eyebrow="Travel Guide"
        title="Ramnagar & Corbett"
        highlight="Travel Notes."
        subtitle="Practical local itineraries, safari gate guidance, family kitchen planning, and retreat checklists from Bailpokhra."
      />

      <section className="section-pad pt-4">
        <div className="container">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
            <div className="d-flex flex-wrap gap-2" role="group" aria-label="Filter travel guides by topic">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pill-tab ${selectedCategory === cat ? "active" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Link to="/attractions" className="btn-stone-outline">
              Open Nearby Attractions Map <ArrowRight size={14} />
            </Link>
          </div>

          <div className="row g-4">
            {visibleGuides.map((post) => (
              <div key={post.slug} className="col-md-6">
                <article className="soneva-card h-100 d-flex flex-column">
                  <div className="soneva-media">
                    <img
                      {...getCardImageProps(post.image, "(max-width: 767px) 92vw, 540px")}
                      alt={post.imageAlt}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="soneva-tag">{post.category}</span>
                  </div>
                  <div className="p-4 p-md-5 d-flex flex-column flex-grow-1 justify-content-between">
                    <div>
                      <div className="d-flex align-items-center gap-3 x-small text-muted-stone mb-2">
                        <span className="d-inline-flex align-items-center gap-1">
                          <BookOpen size={12} aria-hidden="true" /> {post.readingTime}
                        </span>
                        <span>{post.publishedAt}</span>
                      </div>
                      <h2 className="font-serif fs-3 text-ink mb-2">{post.title}</h2>
                      <p className="small text-secondary-stone mb-4">{post.excerpt}</p>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <Link to={`/guide/${post.slug}`} className="btn-espresso py-2 px-3">
                        Read Full Guide <ArrowRight size={14} />
                      </Link>
                      <Link to={post.cta.to} className="btn-stone-outline py-2 px-3">
                        {post.cta.label}
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
