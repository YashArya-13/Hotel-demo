import React, { useState } from "react";
import { X, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

export default function PhotoGallery() {
  const categories = ["All", "Suites", "Forest Grounds", "Gastronomy", "Wildlife & Safari", "Soma Spa"];

  const photos = [
    {
      id: 1,
      category: "Suites",
      title: "Mulberry Family Villa Private Deck",
      src: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 2,
      category: "Suites",
      title: "Executive Forest View Suite Bedroom",
      src: "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 3,
      category: "Forest Grounds",
      title: "Heated Forest Infinity Pool at Sunset",
      src: "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 4,
      category: "Gastronomy",
      title: "The Kumaon Terrace Alfresco Starlit Dinner",
      src: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 5,
      category: "Gastronomy",
      title: "The Orchard Bar Artisanal Mountain Cocktails",
      src: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 6,
      category: "Wildlife & Safari",
      title: "Royal Bengal Tiger in Jim Corbett Grasslands",
      src: "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 7,
      category: "Wildlife & Safari",
      title: "Herds of Wild Asian Elephants at Ramganga",
      src: "https://images.unsplash.com/photo-1557050543-4d5f4e07ef46?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 8,
      category: "Soma Spa",
      title: "Ayurvedic Herbal Oil Therapy Pavilion",
      src: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=1200&auto=format&fit=crop&q=80",
    },
    {
      id: 9,
      category: "Forest Grounds",
      title: "Riverside Bonfire Deck & Folk Evening",
      src: "https://images.unsplash.com/photo-1526481280693-3bfa7568e0f3?w=1200&auto=format&fit=crop&q=80",
    },
  ];

  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const filteredPhotos = photos.filter((p) => {
    if (activeCategory === "All") return true;
    return p.category === activeCategory;
  });

  const openLightbox = (index) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const prevPhoto = (e) => {
    e.stopPropagation();
    setLightboxIndex((prev) => (prev > 0 ? prev - 1 : filteredPhotos.length - 1));
  };

  const nextPhoto = (e) => {
    e.stopPropagation();
    setLightboxIndex((prev) => (prev < filteredPhotos.length - 1 ? prev + 1 : 0));
  };

  return (
    <section className="photo-gallery-section section-padding bg-noir" id="gallery">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <div className="section-label-luxury justify-content-center">
            <span className="label-line"></span>
            VISUAL SANCTUARY PORTFOLIO
            <span className="label-line"></span>
          </div>
          <h2 className="section-headline-serif text-white">
            Moments in Stillness.<br />
            <em>A Glimpse into Mulberry.</em>
          </h2>
          <p className="text-muted-luxury mt-3">
            Preview our architectural lines, secluded forest pathways, gourmet creations, and untamed Corbett wildlife captures.
          </p>
        </div>

        {/* Gallery Filter Tabs */}
        <div className="d-flex justify-content-center flex-wrap gap-2 mb-5">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`btn-luxury-pill ${activeCategory === cat ? "active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Photos Grid */}
        <div className="row g-3">
          {filteredPhotos.map((photo, index) => (
            <div key={photo.id} className="col-lg-4 col-md-6">
              <div className="gallery-item-wrap shadow-luxury" onClick={() => openLightbox(index)}>
                <img src={photo.src} alt={photo.title} className="gallery-img" loading="lazy" />
                <div className="gallery-overlay">
                  <span className="gallery-category-badge">{photo.category}</span>
                  <h4 className="gallery-title font-serif text-white">{photo.title}</h4>
                  <div className="gallery-zoom-icon">
                    <Maximize2 size={18} className="gold-text" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Fullscreen Lightbox Modal */}
        {lightboxIndex !== null && filteredPhotos[lightboxIndex] && (
          <div className="luxury-lightbox-backdrop" onClick={closeLightbox}>
            <button className="lightbox-close" onClick={closeLightbox} aria-label="Close Lightbox">
              <X size={24} />
            </button>

            <button className="lightbox-nav-btn prev" onClick={prevPhoto} aria-label="Previous Photo">
              <ChevronLeft size={32} />
            </button>

            <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
              <img
                src={filteredPhotos[lightboxIndex].src}
                alt={filteredPhotos[lightboxIndex].title}
                className="lightbox-img"
              />
              <div className="lightbox-caption text-center mt-3">
                <span className="gold-badge mb-2 d-inline-block">
                  {filteredPhotos[lightboxIndex].category}
                </span>
                <h4 className="font-serif text-white mb-0 fs-4">
                  {filteredPhotos[lightboxIndex].title}
                </h4>
                <div className="text-muted-luxury x-small mt-1">
                  Photo {lightboxIndex + 1} of {filteredPhotos.length}
                </div>
              </div>
            </div>

            <button className="lightbox-nav-btn next" onClick={nextPhoto} aria-label="Next Photo">
              <ChevronRight size={32} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
