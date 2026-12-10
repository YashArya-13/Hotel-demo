import React, { useState } from "react";
import { ArrowRight, Star, Compass, Utensils, MessageCircle, Sparkles } from "lucide-react";
import { ROOMS, getOwnerWhatsappNumber } from "../services/hotelService";
import { Link, useRouter } from "../context/RouterContext";
import { useCurrency } from "../context/CurrencyContext";
import Hero from "../components/Hero";
import EstateStory from "../components/EstateStory";
import RoomCard from "../components/RoomCard";
import SuiteModal from "../components/SuiteModal";

export default function Home() {
  const { navigate } = useRouter();
  const { formatPrice } = useCurrency();
  const [selectedSuite, setSelectedSuite] = useState(null);

  const featuredRooms = ROOMS.slice(0, 2);

  const gateways = [
    {
      title: "Suites & Villas",
      subtitle: "4 Curated Sanctuaries",
      desc: "Garden-view chambers, serene suites, and family wings starting at " + formatPrice(2800) + "/night.",
      image: "/images/suite-deluxe.jpg",
      to: "/suites",
    },
    {
      title: "Corbett Safaris & Grounds",
      subtitle: "Dhikala · Bijrani · Jhirna",
      desc: "Interactive zone tracker, advance jeep permit coordination, and property map.",
      image: "/images/hotel-exterior.jpg",
      to: "/experiences",
    },
    {
      title: "In-House Kitchen & Dining",
      subtitle: "Fresh Pahadi & Homestyle Meals",
      desc: "Modern modular culinary prep, terrace dining, and dawn safari breakfast hampers.",
      image: "/images/hotel-kitchen.jpg",
      to: "/dining",
    },
    {
      title: "Visual Portfolio",
      subtitle: "Inside Mulberry",
      desc: "Browse our real architecture, manicured front lawns, suites, and kitchen spaces.",
      image: "/images/suite-serene.jpg",
      to: "/gallery",
    },
  ];

  const reviews = [
    {
      guest: "Vikram & Radhika Singhania",
      city: "New Delhi",
      quote: "Quiet, sunlit rooms and genuinely warm service right near Corbett National Park.",
    },
    {
      guest: "Alexander Wright",
      city: "London, UK",
      quote: "Spotless grounds, thoughtful hosts, and effortless morning safari coordination.",
    },
    {
      guest: "Meera & Siddharth Mehta",
      city: "Mumbai",
      quote: "Relaxed lawn evenings and fresh homestyle food from their kitchen made our trip special.",
    },
  ];

  const handleReserveRoom = (roomId) => {
    navigate(`/reserve?suite=${roomId}`, { state: { room_type: roomId } });
  };

  return (
    <div>
      {/* 1. Hero + Quick Booking Dock */}
      <Hero rooms={ROOMS} />

      {/* 2. Barefoot Heritage & Estate Architecture */}
      <EstateStory />

      {/* 3. Signature Suites Preview */}
      <section className="section-pad bg-sand">
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-7">
              <span className="eyebrow-label">Signature Sanctuaries</span>
              <h2 className="editorial-heading">
                Suites Crafted for <em>Quiet Mornings.</em>
              </h2>
            </div>
            <div className="col-lg-5 text-lg-end mt-3 mt-lg-0">
              <Link to="/suites" className="btn-stone-outline">
                View All 4 Suites <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="row g-4">
            {featuredRooms.map((room) => (
              <div key={room.id} className="col-lg-6">
                <RoomCard
                  room={room}
                  onEnquire={handleReserveRoom}
                  onViewDetails={(r) => setSelectedSuite(r)}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Corbett Wilderness & Culinary Editorial Split */}
      <section className="section-pad bg-linen">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-6">
              <div className="soneva-card h-100 d-flex flex-column">
                <div className="soneva-media">
                  <img src="/images/hotel-exterior.jpg" alt="Jim Corbett Gateway at Mulberry" loading="lazy" />
                  <span className="soneva-tag">15 Mins to Safari Gates</span>
                </div>
                <div className="p-4 p-md-5 d-flex flex-column flex-grow-1 justify-content-between">
                  <div>
                    <div className="x-small text-accent fw-medium d-inline-flex align-items-center gap-1 mb-2">
                      <Compass size={13} /> Corbett National Park
                    </div>
                    <h3 className="font-serif fs-2 text-ink mb-2">
                      Dawn Drives into Dhikala, Bijrani &amp; Jhirna
                    </h3>
                    <p className="text-secondary-stone small mb-4">
                      Stay peacefully outside the crowded market strip while staying minutes from Ramnagar&apos;s primary safari gates, complete with permit assistance and early 5:30 AM departure support.
                    </p>
                  </div>
                  <Link to="/experiences?tab=safaris" className="btn-stone-outline align-self-start">
                    Explore Safari Zones <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="soneva-card h-100 d-flex flex-column">
                <div className="soneva-media">
                  <img src="/images/hotel-kitchen.jpg" alt="In-House Modular Kitchen at Mulberry" loading="lazy" />
                  <span className="soneva-tag">Fresh Homestyle Prep</span>
                </div>
                <div className="p-4 p-md-5 d-flex flex-column flex-grow-1 justify-content-between">
                  <div>
                    <div className="x-small text-accent fw-medium d-inline-flex align-items-center gap-1 mb-2">
                      <Utensils size={13} /> Dining &amp; Kitchen
                    </div>
                    <h3 className="font-serif fs-2 text-ink mb-2">
                      Wholesome Kumaoni Meals, Cooked Fresh
                    </h3>
                    <p className="text-secondary-stone small mb-4">
                      From comforting Pahadi thalis and freshly prepared breakfast boxes to sunset tea and snacks out on the manicured green lawn, everything is crafted in our clean modular kitchen.
                    </p>
                  </div>
                  <Link to="/dining" className="btn-stone-outline align-self-start">
                    Discover Dining <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Dedicated Page Directory */}
      <section className="section-pad bg-sand">
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-7">
              <span className="eyebrow-label">Explore The Estate</span>
              <h2 className="editorial-heading">
                Every Aspect of <em>Your Stay.</em>
              </h2>
            </div>
            <div className="col-lg-5 text-lg-end mt-2 mt-lg-0">
              <Link to="/reserve" className="btn-espresso">
                Direct Reservation <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="row g-4">
            {gateways.map((item) => (
              <div key={item.to} className="col-md-6 col-lg-3">
                <Link to={item.to} className="soneva-card h-100 d-flex flex-column text-decoration-none">
                  <div className="soneva-media">
                    <img src={item.image} alt={item.title} loading="lazy" />
                  </div>
                  <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                    <div>
                      <div className="x-small text-accent fw-medium mb-1">{item.subtitle}</div>
                      <h3 className="font-serif fs-4 text-ink mb-2">{item.title}</h3>
                      <p className="x-small text-secondary-stone mb-3">{item.desc}</p>
                    </div>
                    <div className="x-small fw-semibold text-ink d-inline-flex align-items-center gap-1">
                      Open Page <ArrowRight size={13} />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Guest Impressions + Direct Concierge & Owner WhatsApp Band */}
      <section className="section-pad bg-linen">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
            <span className="eyebrow-label mb-0">Guest Impressions</span>
            <span className="x-small text-muted-stone d-inline-flex align-items-center gap-1">
              <Star size={13} fill="#8C6D46" color="#8C6D46" /> 4.9 / 5 Verified Rating
            </span>
          </div>

          <div className="row g-4 pb-5 mb-5 border-bottom" style={{ borderColor: "var(--line)" }}>
            {reviews.map((rev) => (
              <div className="col-md-4" key={rev.guest}>
                <p className="font-serif fs-5 text-ink mb-2">&ldquo;{rev.quote}&rdquo;</p>
                <div className="x-small text-muted-stone">
                  <strong className="text-ink">{rev.guest}</strong> · {rev.city}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 p-md-5 rounded border bg-paper d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4" style={{ borderColor: "var(--line)" }}>
            <div>
              <span className="eyebrow-label mb-1">Personal Assistance</span>
              <h3 className="font-serif fs-2 text-ink mb-1">
                Planning Your Ramnagar Retreat?
              </h3>
              <p className="small text-secondary-stone mb-0">
                Reserve online to generate your digital folio and send booking details straight to the owner&apos;s WhatsApp, or chat with our AI Concierge.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2 flex-shrink-0">
              <Link to="/concierge" className="btn-stone-outline">
                <Sparkles size={14} /> AI Concierge
              </Link>
              <a
                href={`https://wa.me/${getOwnerWhatsappNumber()}?text=${encodeURIComponent("Hello Mulberry Hotel Owner, I would like to plan a stay.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-subtle"
              >
                <MessageCircle size={14} /> Owner WhatsApp
              </a>
              <Link to="/reserve" className="btn-espresso">
                Reserve Stay <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {selectedSuite && (
        <SuiteModal
          suite={selectedSuite}
          onClose={() => setSelectedSuite(null)}
          onSelectSuite={(r) => handleReserveRoom(r.id)}
        />
      )}
    </div>
  );
}
