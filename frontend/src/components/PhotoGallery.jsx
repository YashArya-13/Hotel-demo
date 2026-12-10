import React, { useState, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

export default function PhotoGallery() {
  const categories = ["All", "Exterior & Grounds", "Guest Suites", "Culinary & Kitchen"];

  const photos = [
    {
      id: 1,
      category: "Exterior & Grounds",
      title: "Mulberry Hotel Facade & Front Lawn",
      src: "/images/hotel-exterior.jpg",
      featured: true,
    },
    {
      id: 2,
      category: "Guest Suites",
      title: "Deluxe Garden Room with Twin Draped Windows",
      src: "/images/suite-deluxe.jpg",
    },
    {
      id: 3,
      category: "Guest Suites",
      title: "Executive Sanctuary Suite & Balcony Access",
      src: "/images/suite-serene.jpg",
    },
    {
      id: 4,
      category: "Guest Suites",
      title: "Classic Comfort Bedroom with Wooden Headboard",
      src: "/images/suite-classic.jpg",
    },
    {
      id: 5,
      category: "Culinary & Kitchen",
      title: "In-House Modular Kitchen & Dining Prep",
      src: "/images/hotel-kitchen.jpg",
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
          <div className="col-lg-6">
            <span className="eyebrow-label">Visual Portfolio</span>
            <h2 className="editorial-heading">
              A Quiet Glimpse <em>Inside Mulberry.</em>
            </h2>
          </div>
          <div className="col-lg-6 mt-3 mt-lg-0 d-flex flex-wrap gap-2 justify-content-lg-end">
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
              <div key={photo.id} className={isHeroTile ? "col-12" : "col-md-6"}>
                <div
                  className={`gallery-tile ${isHeroTile ? "featured" : ""}`}
                  onClick={() => setLightboxIndex(index)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && setLightboxIndex(index)}
                >
                  <img src={photo.src} alt={photo.title} loading="lazy" />
                  <div className="gallery-caption-scrim">
                    <div className="d-flex justify-content-between align-items-end">
                      <div>
                        <span className="x-small text-white opacity-75 text-uppercase tracking-wide d-block mb-1">
                          {photo.category}
                        </span>
                        <h4 className="font-serif text-white mb-0 fs-4">{photo.title}</h4>
                      </div>
                      <Maximize2 size={16} className="text-white opacity-75" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {lightboxIndex !== null && filteredPhotos[lightboxIndex] && (
          <div className="lightbox-backdrop" onClick={() => setLightboxIndex(null)}>
            <button
              type="button"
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
                alt={filteredPhotos[lightboxIndex].title}
                style={{ maxHeight: "68dvh", margin: "0 auto", borderRadius: "8px" }}
              />
              <div className="mt-3 text-white">
                <span className="x-small opacity-75 text-uppercase tracking-wide d-block mb-1">
                  {filteredPhotos[lightboxIndex].category} · {lightboxIndex + 1} / {filteredPhotos.length}
                </span>
                <h4 className="font-serif mb-0 fs-4">{filteredPhotos[lightboxIndex].title}</h4>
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
