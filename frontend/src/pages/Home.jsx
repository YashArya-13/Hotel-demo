import React, { useEffect, useState } from "react";
import { getRooms, FALLBACK_ROOMS } from "../services/api";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import EstateStory from "../components/EstateStory";
import RoomCard from "../components/RoomCard";
import SuiteModal from "../components/SuiteModal";
import EstateMap from "../components/EstateMap";
import SafariTracker from "../components/SafariTracker";
import CuratedPackages from "../components/CuratedPackages";
import DiningSection from "../components/DiningSection";
import WellnessSection from "../components/WellnessSection";
import ExperiencesSection from "../components/ExperiencesSection";
import PhotoGallery from "../components/PhotoGallery";
import ReviewsSection from "../components/ReviewsSection";
import BookingForm from "../components/BookingForm";
import FaqSection from "../components/FaqSection";
import Footer from "../components/Footer";
import ConciergeWidget from "../components/ConciergeWidget";
import AiConciergeModal from "../components/AiConciergeModal";

export default function Home() {
  const [rooms, setRooms] = useState(FALLBACK_ROOMS);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedSuiteForModal, setSelectedSuiteForModal] = useState(null);
  const [prefillData, setPrefillData] = useState(null);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);

  useEffect(() => {
    getRooms()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setRooms(data);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch remote rooms, falling back:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  // Filtered rooms based on category tab
  const categories = ["All", "Garden View", "Forest Suite", "Private Villa", "Classic Room"];

  const filteredRooms = rooms.filter((r) => {
    if (activeCategory === "All") return true;
    if (r.category && r.category.toLowerCase().includes(activeCategory.toLowerCase())) return true;
    if (r.name && r.name.toLowerCase().includes(activeCategory.toLowerCase())) return true;
    return false;
  });

  // Handler when user clicks "Reserve This Suite" on a room card or modal
  function handleEnquireSuite(roomId) {
    setPrefillData((prev) => ({
      ...prev,
      room_type: roomId,
    }));
    const el = document.getElementById("reservation");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  // Handler when user submits the quick filter bar in Hero
  function handleHeroQuickFilter(data) {
    setPrefillData(data);
  }

  // Handler when user selects a Safari zone in SafariTracker
  function handleSelectSafari(zoneName) {
    setPrefillData((prev) => ({
      ...prev,
      safariRequested: true,
      message: (prev?.message ? prev.message + "\n" : "") + `[Inquired Safari Zone: ${zoneName}]`,
    }));
    const el = document.getElementById("reservation");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  // Handler when user selects a Package in CuratedPackages
  function handleSelectPackage(pkg) {
    setPrefillData((prev) => ({
      ...prev,
      message: (prev?.message ? prev.message + "\n" : "") + `[Selected Package: ${pkg.title} - ${pkg.nights} (${pkg.price})]`,
    }));
    const el = document.getElementById("reservation");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="luxury-app-root">
      <Navbar
        onBookClick={() => {
          const el = document.getElementById("reservation");
          el?.scrollIntoView({ behavior: "smooth" });
        }}
        onOpenAiChat={() => setIsAiChatOpen(true)}
      />

      <main>
        {/* Cinematic Hero */}
        <Hero rooms={rooms} onQuickFilter={handleHeroQuickFilter} />

        {/* Heritage & Estate Story */}
        <EstateStory />

        {/* Suites & Private Villas */}
        <section className="suites-section section-padding bg-surface" id="suites">
          <div className="container">
            <div className="row align-items-end mb-5">
              <div className="col-lg-7">
                <div className="section-label-luxury">
                  <span className="label-line"></span>
                  ACCOMMODATION PORTFOLIO
                </div>
                <h2 className="section-headline-serif">
                  Sanctuaries of Rest,<br />
                  <em>Designed for Solitude.</em>
                </h2>
              </div>
              <div className="col-lg-5 text-lg-end mt-3 mt-lg-0">
                <p className="text-muted-luxury mb-0">
                  Each suite and private villa at Mulberry captures the serenity of Ramnagar's sal forests, featuring handcrafted teak furnishings, organic linens, and personal butler attention.
                </p>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="suites-filter-tabs d-flex flex-wrap gap-2 mb-5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`btn-luxury-pill ${activeCategory === cat ? "active" : ""}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat === "All" ? "All Sanctuaries" : cat}
                </button>
              ))}
            </div>

            {/* Rooms Grid */}
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-warning" role="status">
                  <span className="visually-hidden">Loading suites...</span>
                </div>
                <p className="text-muted-luxury mt-3 small">Loading available sanctuaries...</p>
              </div>
            ) : filteredRooms.length > 0 ? (
              <div className="row g-4">
                {filteredRooms.map((room) => (
                  <div key={room.id} className="col-lg-6">
                    <RoomCard
                      room={room}
                      onEnquire={handleEnquireSuite}
                      onViewDetails={(r) => setSelectedSuiteForModal(r)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-5 bg-white border p-4">
                <h4 className="font-serif">No suites match this filter</h4>
                <p className="text-muted small">Please select another sanctuary category above.</p>
                <button className="btn btn-luxury-outline-dark btn-sm mt-2" onClick={() => setActiveCategory("All")}>
                  Show All Sanctuaries
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Modal for Suite Overview */}
        {selectedSuiteForModal && (
          <SuiteModal
            suite={selectedSuiteForModal}
            onClose={() => setSelectedSuiteForModal(null)}
            onSelectSuite={(r) => handleEnquireSuite(r.id)}
          />
        )}

        {/* Interactive 10-Acre Estate Map */}
        <EstateMap />

        {/* Corbett Wildlife Safari Zone Tracker */}
        <SafariTracker onSelectSafari={handleSelectSafari} />

        {/* Curated Signature Packages */}
        <CuratedPackages onSelectPackage={handleSelectPackage} />

        {/* Gastronomy & Lounges */}
        <DiningSection />

        {/* Soma Wellness & Spa */}
        <WellnessSection />

        {/* Corbett Expeditions */}
        <ExperiencesSection />

        {/* Interactive Photo Lightbox Gallery */}
        <PhotoGallery />

        {/* Discerning Guest Accolades */}
        <ReviewsSection />

        {/* VIP Reservation Section */}
        <section className="reservation-section section-padding bg-noir" id="reservation">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-xl-9 col-lg-10">
                <BookingForm rooms={rooms} prefillData={prefillData} />
              </div>
            </div>
          </div>
        </section>

        {/* Concierge FAQs */}
        <FaqSection />
      </main>

      {/* Ultra Luxury Footer */}
      <Footer />

      {/* Floating Speed Dial Concierge Widget */}
      <ConciergeWidget onOpenAiChat={() => setIsAiChatOpen(true)} />

      {/* AI Concierge Chatbot Dialog */}
      <AiConciergeModal isOpen={isAiChatOpen} onClose={() => setIsAiChatOpen(false)} />
    </div>
  );
}
