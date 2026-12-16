import React, { useState, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

export default function PhotoGallery() {
  const categories = [
    "All",
    "Exterior & Grounds",
    "Rooms & Family BHK",
    "Guests Self Kitchen",
    "Dining & Events",
    "Swimming Pool",
    "Tariff & Menu",
  ];

  const photos = [
    {
      id: 1,
      category: "Exterior & Grounds",
      title: "Mulberry Homestay Facade & Terraced Garden",
      src: "/images/homestay-exterior.webp",
      featured: true,
    },
    {
      id: 2,
      category: "Dining & Events",
      title: "Conference Room — Meetings, Workshops & Group Lounge (₹5,000)",
      src: "/images/conference-room.webp",
    },
    {
      id: 3,
      category: "Guests Self Kitchen",
      title: "Guests Self Kitchen — Modular Counter, Gas Stove & Water Purifier",
      src: "/images/hotel-kitchen.webp",
    },
    {
      id: 4,
      category: "Swimming Pool",
      title: "Indoor Swimming Pool & Shallow Splash Plunge (₹150 / Person)",
      src: "/images/swimming-pool.webp",
    },
    {
      id: 5,
      category: "Dining & Events",
      title: "String-Lit Veranda & Open Turf Dining Terrace",
      src: "/images/dining-terrace.webp",
    },
    {
      id: 6,
      category: "Dining & Events",
      title: "Party, Birthday & Conference Hall (Up to 10 Families)",
      src: "/images/event-party-hall.webp",
    },
    {
      id: 7,
      category: "Rooms & Family BHK",
      title: "Single Room (with A.C.) — Deluxe Air-Conditioned Suite",
      src: "/images/room-ac-deluxe.webp",
    },
    {
      id: 8,
      category: "Rooms & Family BHK",
      title: "Deluxe A.C. Chamber with Wardrobe & Sitting Table",
      src: "/images/room-nonac-classic.webp",
    },
    {
      id: 9,
      category: "Rooms & Family BHK",
      title: "Single Bed in Room (₹800/night) — Individual Bed for Sleeping",
      src: "/images/room-twin-sharing.webp",
    },
    {
      id: 10,
      category: "Rooms & Family BHK",
      title: "Single Room (Basic) — Quiet Minimalist Sanctuary",
      src: "/images/suite-serene.webp",
    },
    {
      id: 11,
      category: "Rooms & Family BHK",
      title: "Family Room (1 BHK) Bedroom & Interior View",
      src: "/images/suite-deluxe.webp",
    },
    {
      id: 12,
      category: "Rooms & Family BHK",
      title: "Single Room (without A.C.) — Classic Wooden Bed Room",
      src: "/images/suite-classic.webp",
    },
    {
      id: 13,
      category: "Exterior & Grounds",
      title: "Paved Courtyard & Gated On-Site Parking Area",
      src: "/images/courtyard-parking.webp",
    },
    {
      id: 14,
      category: "Exterior & Grounds",
      title: "Front Green Lawn & Homestay Architecture",
      src: "/images/hotel-exterior.webp",
    },
    {
      id: 15,
      category: "Tariff & Menu",
      title: "Official Room Tariff & Event Services Rate Card",
      src: "/images/tariff-rate-card.webp",
      isPoster: true,
    },
    {
      id: 16,
      category: "Tariff & Menu",
      title: "Weekly Homestyle Breakfast, Lunch & Dinner Menu",
      src: "/images/menu-weekly.webp",
      isPoster: true,
    },
  ];

  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const filteredPhotos = photos.filter(
    (p) => activeCategory === "All" || p.category === activeCategory
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev > 0 ? prev - 1 : filteredPhotos.length - 1));
      }
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev < filteredPhotos.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, filteredPhotos.length]);

  const prevPhoto = (e) => {
    e.stopPropagation();
    setLightboxIndex((prev) => (prev > 0 ? prev - 1 : filteredPhotos.length - 1));
  };

  const nextPhoto = (e) => {
    e.stopPropagation();
    setLightboxIndex((prev) => (prev < filteredPhotos.length - 1 ? prev + 1 : 0));
  };

  return (
    <section className="section-pad bg-sand" id="gallery">
      <div className="container">
        <div className="row align-items-end mb-4">
          <div className="col-lg-5">
            <span className="eyebrow-label">Visual Portfolio by Space &amp; Role</span>
            <h2 className="editorial-heading">
              Explore Every Space at <em>Mulberry Homestay.</em>
            </h2>
          </div>
          <div className="col-lg-7 mt-3 mt-lg-0 d-flex flex-wrap gap-2 justify-content-lg-end">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-tab ${activeCategory === cat ? "active" : ""}`}
                onClick={() => {
                  setActiveCategory(cat);
                  setLightboxIndex(null);
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="row g-3">
          {filteredPhotos.map((photo, index) => {
            const isHeroTile = activeCategory === "All" && photo.featured;
            return (
              <div key={photo.id} className={isHeroTile ? "col-12" : "col-md-6 col-lg-4"}>
                <div
                  className={`gallery-tile ${isHeroTile ? "featured" : ""}`}
                  style={photo.isPoster ? { backgroundColor: "#1f1d1a" } : undefined}
                  onClick={() => setLightboxIndex(index)}
                  role="button"
                  tabIndex={0}
                  aria-label={`View photo: ${photo.title}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setLightboxIndex(index);
                    }
                  }}
                >
                  <img
                    src={photo.src}
                    alt={`${photo.title} — Mulberry Homestay Ramnagar`}
                    loading="lazy"
                    decoding="async"
                    style={
                      photo.isPoster
                        ? { objectFit: "contain", padding: "8px" }
                        : { objectPosition: "center 55%" }
                    }
                  />
                  <div className="gallery-caption-scrim">
                    <div className="d-flex justify-content-between align-items-end">
                      <div>
                        <span className="x-small text-white opacity-75 text-uppercase tracking-wide d-block mb-1">
                          {photo.category}
                        </span>
                        <h3 className="font-serif text-white mb-0 fs-5">{photo.title}</h3>
                      </div>
                      <Maximize2 size={15} className="text-white opacity-75 flex-shrink-0 ms-2" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {lightboxIndex !== null && filteredPhotos[lightboxIndex] && (
          <div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-lightbox-title"
            onClick={() => setLightboxIndex(null)}
          >
            <button
              type="button"
              autoFocus
              className="lightbox-btn close"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close Lightbox"
            >
              <X size={20} />
            </button>

            <button
              type="button"
              className="lightbox-btn prev"
              onClick={prevPhoto}
              aria-label="Previous Photo"
            >
              <ChevronLeft size={22} />
            </button>

            <div className="text-center" style={{ maxWidth: "960px", width: "100%" }} onClick={(e) => e.stopPropagation()}>
              <img
                src={filteredPhotos[lightboxIndex].src}
                alt={`${filteredPhotos[lightboxIndex].title} — Mulberry Homestay Ramnagar`}
                decoding="async"
                style={{ maxHeight: "74dvh", margin: "0 auto", borderRadius: "8px", objectFit: "contain" }}
              />
              <div className="mt-3 text-white">
                <span className="x-small opacity-75 text-uppercase tracking-wide d-block mb-1">
                  {filteredPhotos[lightboxIndex].category} · {lightboxIndex + 1} / {filteredPhotos.length}
                </span>
                <h3 id="gallery-lightbox-title" className="font-serif mb-0 fs-4">{filteredPhotos[lightboxIndex].title}</h3>
              </div>
            </div>

            <button
              type="button"
              className="lightbox-btn next"
              onClick={nextPhoto}
              aria-label="Next Photo"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
