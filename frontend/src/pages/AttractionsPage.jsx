import React, { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Clock,
  Navigation,
  MessageCircle,
  Compass,
  ArrowRight,
  X,
  Info,
  Sparkles,
} from "lucide-react";
import {
  ATTRACTIONS,
  ATTRACTIONS_ORIGIN_ADDRESS,
  HOTEL_INFO,
  fetchAttractions,
  formatAttractionDuration,
  buildAttractionDirectionsUrl,
  buildAttractionMapEmbedUrl,
  buildSightseeingWhatsappUrl,
} from "../services/hotelService";
import { trackEvent } from "../utils/analytics";
import { Link } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";

export default function AttractionsPage() {
  const [attractions, setAttractions] = useState(ATTRACTIONS);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedMapSpot, setSelectedMapSpot] = useState(ATTRACTIONS[1] || ATTRACTIONS[0]);
  const [previewOriginPin, setPreviewOriginPin] = useState(false);
  const [exploreItem, setExploreItem] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAttractions(ATTRACTIONS).then((rows) => {
      if (!active) return;
      setAttractions(rows);
      if (rows.length > 0) {
        setSelectedMapSpot((prev) => rows.find((r) => r.name === prev?.name) || rows[0]);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setExploreItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(attractions.map((a) => a.category).filter(Boolean)));
    return ["All", ...cats];
  }, [attractions]);

  const filteredAttractions = useMemo(() => {
    if (activeCategory === "All") return attractions;
    return attractions.filter((a) => a.category === activeCategory);
  }, [attractions, activeCategory]);

  const getDurationText = (item) =>
    item.duration_note
      ? item.duration_note
      : `approx. ${formatAttractionDuration(item.duration_minutes)}`;

  const handleImageError = (e, fallbackSrc) => {
    if (e.currentTarget.dataset.fallbackApplied) return;
    e.currentTarget.dataset.fallbackApplied = "1";
    e.currentTarget.src = fallbackSrc || "/images/homestay-exterior.webp";
  };

  const mapEmbedUrl = previewOriginPin
    ? buildAttractionMapEmbedUrl(null)
    : buildAttractionMapEmbedUrl(selectedMapSpot);

  return (
    <div>
      <PageHeader
        eyebrow="Explore Nearby · Kumaon & Corbett"
        title="Nearby Sacred Sites,"
        highlight="Lakes & Tiger Reserve."
        subtitle="Curated day trips from Mulberry Homestay on Devi Mandir Road, Bail Pokhra — temples, waterfalls, museums, Naini Lake, and Jim Corbett National Park."
      />

      {/* INTERACTIVE ROUTE & MAP SECTION */}
      <section className="section-pad bg-sand border-bottom" style={{ borderColor: "var(--line)" }}>
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-8">
              <span className="eyebrow-label">Interactive Route Planner</span>
              <h2 className="editorial-heading">
                Departing from <em>Bail Pokhra Foothills.</em>
              </h2>
            </div>
            <div className="col-lg-4 text-lg-end mt-2 mt-lg-0">
              <span className="x-small text-muted-stone d-inline-flex align-items-center gap-1">
                <Info size={13} className="text-accent" /> All distances &amp; driving durations are estimates.
              </span>
            </div>
          </div>

          {/* Destination Quick Pills for Interactive Map */}
          <div className="d-flex flex-wrap gap-2 mb-4">
            <button
              type="button"
              className={`pill-tab ${previewOriginPin ? "active" : ""}`}
              onClick={() => setPreviewOriginPin(true)}
            >
              <MapPin size={13} /> Homestay Start Pin
            </button>
            {attractions.map((item) => {
              const isSelected = !previewOriginPin && selectedMapSpot?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pill-tab ${isSelected ? "active" : ""}`}
                  onClick={() => {
                    setPreviewOriginPin(false);
                    setSelectedMapSpot(item);
                  }}
                >
                  {item.name} ({Number(item.distance_km).toFixed(1)} km)
                </button>
              );
            })}
          </div>

          <div className="row g-4 align-items-stretch">
            <div className="col-lg-7">
              <div
                className="rounded overflow-hidden border bg-paper h-100"
                style={{ borderColor: "var(--line)", minHeight: "390px" }}
              >
                <iframe
                  title={
                    previewOriginPin
                      ? "Mulberry Homestay Starting Location"
                      : `${selectedMapSpot?.name || "Attraction"} Location Map`
                  }
                  src={mapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0, minHeight: "390px", display: "block" }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>

            <div className="col-lg-5">
              <div className="soneva-card h-100 d-flex flex-column justify-content-between p-4 p-md-4 bg-paper">
                <div>
                  <span className="eyebrow-label mb-1">
                    {previewOriginPin ? "Fixed Starting Location" : selectedMapSpot?.category}
                  </span>
                  <h3 className="font-serif fs-2 text-ink mb-2">
                    {previewOriginPin
                      ? "Mulberry Homestay"
                      : selectedMapSpot?.name || "Select a Destination"}
                  </h3>
                  <p className="small text-secondary-stone mb-3">
                    {previewOriginPin
                      ? ATTRACTIONS_ORIGIN_ADDRESS
                      : selectedMapSpot?.description}
                  </p>

                  <div
                    className="p-3 rounded border bg-linen mb-3"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <div className="x-small text-uppercase tracking-wide text-muted-stone mb-1">
                      Route Starting Point
                    </div>
                    <div className="x-small fw-medium text-ink mb-2">
                      {ATTRACTIONS_ORIGIN_ADDRESS}
                    </div>

                    {!previewOriginPin && selectedMapSpot && (
                      <>
                        <div className="x-small text-uppercase tracking-wide text-muted-stone mb-1">
                          Destination Address
                        </div>
                        <div className="x-small text-secondary-stone mb-2">
                          {selectedMapSpot.destination_address}
                        </div>
                        <div className="d-flex flex-wrap gap-3 pt-2 border-top x-small" style={{ borderColor: "var(--line)" }}>
                          <span className="fw-semibold text-accent">
                            Est. {Number(selectedMapSpot.distance_km).toFixed(1)} km
                          </span>
                          <span className="text-secondary-stone">
                            Drive time: {getDurationText(selectedMapSpot)} (est.)
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="d-flex flex-column gap-2">
                  {previewOriginPin ? (
                    <a
                      href={HOTEL_INFO.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-espresso w-100"
                      onClick={() =>
                        trackEvent("directions_click", {
                          source_section: "attractions_map",
                          destination: "Mulberry Homestay",
                        })
                      }
                    >
                      <Navigation size={14} /> Open Homestay Pin in Google Maps
                    </a>
                  ) : (
                    selectedMapSpot && (
                      <a
                        href={buildAttractionDirectionsUrl(selectedMapSpot)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-espresso w-100"
                        onClick={() =>
                          trackEvent("directions_click", {
                            source_section: "attractions_map",
                            destination: selectedMapSpot.name,
                            category: selectedMapSpot.category,
                          })
                        }
                      >
                        <Navigation size={14} /> Get Directions from Homestay
                      </a>
                    )
                  )}
                  <a
                    href={buildSightseeingWhatsappUrl(
                      previewOriginPin ? "" : selectedMapSpot?.name || ""
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp-subtle w-100"
                    onClick={() =>
                      trackEvent("whatsapp_click", {
                        source_section: "attractions_map",
                        destination: previewOriginPin ? "general" : selectedMapSpot?.name || "",
                      })
                    }
                  >
                    <MessageCircle size={14} /> WhatsApp Sightseeing Assistance
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DESTINATIONS CATALOG GRID */}
      <section className="section-pad bg-linen">
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-7">
              <span className="eyebrow-label">Curated Excursions</span>
              <h2 className="editorial-heading">
                6 Remarkable Places <em>Within Easy Reach.</em>
              </h2>
            </div>
            <div className="col-lg-5 text-lg-end mt-2 mt-lg-0">
              <div className="x-small text-muted-stone">
                Showing {filteredAttractions.length} destination
                {filteredAttractions.length === 1 ? "" : "s"} · Distances &amp; times are road estimates
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter attractions by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={activeCategory === cat}
                className={`pill-tab ${activeCategory === cat ? "active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat === "All" ? `All Destinations (${attractions.length})` : cat}
              </button>
            ))}
          </div>

          {/* Responsive 3 / 2 / 1 Column Grid */}
          <div className="row g-4">
            {filteredAttractions.map((item) => (
              <div key={item.id} className="col-12 col-md-6 col-lg-4">
                <article className="soneva-card h-100 d-flex flex-column">
                  <div className="soneva-media">
                    <img
                      src={item.image_url}
                      alt={`${item.name} — nearby attraction from Mulberry Homestay Ramnagar`}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => handleImageError(e, item.fallback_image)}
                    />
                    <span className="soneva-tag">{item.category}</span>
                    <div className="soneva-rate-chip">
                      Est. {Number(item.distance_km).toFixed(1)} km
                    </div>
                  </div>

                  <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 x-small text-muted-stone mb-2">
                        <span className="d-inline-flex align-items-center gap-1 fw-medium text-accent">
                          <MapPin size={12} /> Est. {Number(item.distance_km).toFixed(1)} km
                        </span>
                        <span>·</span>
                        <span className="d-inline-flex align-items-center gap-1">
                          <Clock size={12} className="text-accent" /> {getDurationText(item)} (est.)
                        </span>
                      </div>

                      <h3 className="font-serif fs-4 text-ink mb-2">{item.name}</h3>
                      <p className="text-secondary-stone small mb-3">{item.description}</p>
                    </div>

                    <div className="pt-3 border-top d-flex flex-wrap gap-2" style={{ borderColor: "var(--line)" }}>
                      <a
                        href={buildAttractionDirectionsUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-espresso flex-grow-1 py-2 px-3"
                        onClick={() =>
                          trackEvent("directions_click", {
                            source_section: "attractions_card",
                            destination: item.name,
                            category: item.category,
                          })
                        }
                      >
                        <Navigation size={13} /> Get Directions
                      </a>
                      <button
                        type="button"
                        className="btn-stone-outline py-2 px-3"
                        onClick={() => setExploreItem(item)}
                      >
                        Explore More
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>

          {/* WhatsApp Sightseeing Desk Banner */}
          <div
            className="mt-5 p-4 p-md-5 rounded border bg-paper d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4"
            style={{ borderColor: "var(--line)" }}
          >
            <div>
              <span className="eyebrow-label mb-1">Sightseeing &amp; Local Cab Desk</span>
              <h3 className="font-serif fs-2 text-ink mb-1">
                Need Custom Day-Trip Planning or Cab Support?
              </h3>
              <p className="small text-secondary-stone mb-0">
                Our homestay hosts help arrange trusted local drivers for Kainchi Dham, Nainital Lake, Corbett Falls, and early-morning safari gate transfers.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2 flex-shrink-0">
              <Link to="/reserve" className="btn-stone-outline">
                <Sparkles size={14} /> Book Your Stay <ArrowRight size={14} />
              </Link>
              <a
                href={buildSightseeingWhatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-subtle"
                onClick={() =>
                  trackEvent("whatsapp_click", { source_section: "attractions_banner" })
                }
              >
                <MessageCircle size={14} /> WhatsApp Sightseeing Desk
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE MORE MODAL */}
      {exploreItem && (
        <div className="modal-overlay" onClick={() => setExploreItem(null)}>
          <div
            className="modal-surface"
            style={{ maxWidth: "680px" }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="explore-attraction-title"
          >
            <div className="position-relative" style={{ aspectRatio: "16 / 9", overflow: "hidden" }}>
              <img
                src={exploreItem.image_url}
                alt={exploreItem.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={(e) => handleImageError(e, exploreItem.fallback_image)}
              />
              <button
                type="button"
                autoFocus
                className="btn btn-light btn-sm rounded-circle position-absolute top-0 end-0 m-3 d-flex align-items-center justify-content-center"
                style={{ width: "36px", height: "36px" }}
                aria-label={`Close ${exploreItem.name} details`}
                onClick={() => setExploreItem(null)}
              >
                <X size={16} />
              </button>
              <span className="soneva-tag">{exploreItem.category}</span>
            </div>

            <div className="p-4 p-md-5">
              <div className="d-flex flex-wrap gap-3 x-small text-accent fw-semibold mb-2">
                <span className="d-inline-flex align-items-center gap-1">
                  <MapPin size={13} /> Est. Distance: {Number(exploreItem.distance_km).toFixed(1)} km
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <Clock size={13} /> Est. Drive: {getDurationText(exploreItem)}
                </span>
              </div>

              <h3 id="explore-attraction-title" className="font-serif fs-2 text-ink mb-2">{exploreItem.name}</h3>
              <p className="text-secondary-stone small mb-4">{exploreItem.description}</p>

              <div
                className="p-3 rounded border bg-linen mb-4 x-small"
                style={{ borderColor: "var(--line)" }}
              >
                <div className="mb-2">
                  <strong className="text-ink">Origin:</strong>{" "}
                  <span className="text-secondary-stone">{ATTRACTIONS_ORIGIN_ADDRESS}</span>
                </div>
                <div className="mb-2">
                  <strong className="text-ink">Destination:</strong>{" "}
                  <span className="text-secondary-stone">{exploreItem.destination_address}</span>
                </div>
                {exploreItem.google_place_id && (
                  <div className="mb-2">
                    <strong className="text-ink">Google Place ID:</strong>{" "}
                    <code>{exploreItem.google_place_id}</code>
                  </div>
                )}
                <div className="text-muted-stone">
                  Note: Distances and travel durations are estimated driving figures and may vary with hill traffic and weather.
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <a
                  href={buildAttractionDirectionsUrl(exploreItem)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-espresso"
                >
                  <Navigation size={14} /> Get Google Maps Directions
                </a>
                <a
                  href={buildSightseeingWhatsappUrl(exploreItem.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp-subtle"
                >
                  <MessageCircle size={14} /> Sightseeing Help on WhatsApp
                </a>
                <button
                  type="button"
                  className="btn-stone-outline ms-auto"
                  onClick={() => {
                    setPreviewOriginPin(false);
                    setSelectedMapSpot(exploreItem);
                    setExploreItem(null);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Compass size={14} /> Focus on Route Map
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
