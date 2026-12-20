import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Star,
  Compass,
  Utensils,
  MessageCircle,
  Sparkles,
  Waves,
  Car,
  Wifi,
  ChefHat,
  PartyPopper,
  Info,
  MapPin,
} from "lucide-react";
import {
  HOTEL_INFO,
  ROOMS,
  SERVICE_CATALOG,
  getOwnerWhatsappNumber,
  fetchRooms,
  fetchServices,
} from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { trackEvent } from "../utils/analytics";
import { Link, useRouter } from "../context/RouterContext";
import { useCurrency } from "../context/CurrencyContext";
import Hero from "../components/Hero";
import EstateStory from "../components/EstateStory";
import RoomCard from "../components/RoomCard";
import SuiteModal from "../components/SuiteModal";
import GuestReviewsSection from "../components/GuestReviewsSection";
import LocalFaqSection from "../components/LocalFaqSection";
import { TRAVEL_GUIDES } from "../data/travelGuides";
import { getCardImageProps } from "../utils/responsiveImage";

export default function Home() {
  const { navigate } = useRouter();
  const { formatPrice } = useCurrency();
  const [rooms, setRooms] = useState(ROOMS);
  const [services, setServices] = useState(SERVICE_CATALOG);
  const [selectedSuite, setSelectedSuite] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchRooms(ROOMS),
      fetchServices(SERVICE_CATALOG),
    ]).then(([liveRooms, liveServices]) => {
      if (!active) return;
      setRooms(liveRooms);
      setServices(liveServices);
    });
    return () => {
      active = false;
    };
  }, []);

  const gateways = [
    {
      title: "Indoor Swimming Pool",
      subtitle: "₹150 / Person (On Demand)",
      desc: "Clean mosaic indoor swimming pool with shallow plunge area for families and guests.",
      image: "/images/swimming-pool.webp",
      to: "/experiences?tab=grounds",
    },
    {
      title: "Guests Self Kitchen",
      subtitle: "Included in 1 & 2 BHK Suites",
      desc: "Modular kitchen counter, stove & purified water plus daily home-style menu options.",
      image: "/images/hotel-kitchen.webp",
      to: "/dining",
    },
    {
      title: "Conference & Party Spaces",
      subtitle: "Conference · Party · Birthday",
      desc: "Private Conference Room (₹5,000), Party Room (₹3,000), and celebration setups.",
      image: "/images/conference-room.webp",
      to: "/suites",
    },
    {
      title: "Parking & Visual Tour",
      subtitle: "Full Photo Portfolio",
      desc: "Gated brick-paved courtyard parking, rooms, weekly menu, and official rate cards.",
      image: "/images/courtyard-parking.webp",
      to: "/gallery",
    },
  ];

  const handleReserveRoom = (roomId) => {
    navigate(`/reserve?suite=${roomId}`, { state: { bookingMode: "room", room_type: roomId } });
  };

  const handleReserveService = (serviceId) => {
    navigate("/reserve", { state: { bookingMode: "services", selectedServices: [serviceId] } });
  };

  return (
    <div>
      {/* 1. Hero + Quick Availability Dock */}
      <Hero rooms={rooms} />

      {/* 2. Welcome & Property Highlights */}
      <EstateStory />

      {/* 3. Room Tariff (Per Night) */}
      <section className="section-pad bg-sand" id="rooms-tariff">
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-8">
              <span className="eyebrow-label">10-Room Property · Tariff (Per Night)</span>
              <h2 className="editorial-heading">
                Rooms &amp; Family BHK Suites <em>For Every Stay.</em>
              </h2>
            </div>
            <div className="col-lg-4 text-lg-end mt-3 mt-lg-0">
              <Link to="/suites" className="btn-stone-outline">
                Filter by Category <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="row g-4">
            {rooms.map((room) => (
              <div key={room.id} className="col-lg-4 col-md-6">
                <RoomCard
                  room={room}
                  onEnquire={handleReserveRoom}
                  onViewDetails={(r) => setSelectedSuite(r)}
                />
              </div>
            ))}
          </div>

          {/* 5 Core Facilities Strip */}
          <div className="mt-5 p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
            <div className="row g-3 text-center text-md-start align-items-center">
              <div className="col-6 col-md-4 col-lg">
                <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-ink">
                  <Wifi size={16} className="text-accent" /> Wi-Fi Available
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg">
                <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-ink">
                  <Car size={16} className="text-accent" /> Parking Facility
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg">
                <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-ink">
                  <ChefHat size={16} className="text-accent" /> Home Style Meals
                </div>
              </div>
              <div className="col-6 col-md-6 col-lg">
                <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-ink">
                  <Waves size={16} className="text-accent" /> Swimming Pool Access
                </div>
              </div>
              <div className="col-12 col-md-6 col-lg">
                <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-ink">
                  <PartyPopper size={16} className="text-accent" /> Party &amp; Event Space
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Highlighted Homestay Services & Charges */}
      <section className="section-pad bg-linen" id="homestay-services">
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-8">
              <span className="eyebrow-label">Services &amp; Charges</span>
              <h2 className="editorial-heading">
                Celebrations, Pool &amp; <em>Conference Spaces.</em>
              </h2>
            </div>
            <div className="col-lg-4 text-lg-end mt-3 mt-lg-0 d-flex flex-wrap gap-2 justify-content-lg-end">
              <button
                type="button"
                className="btn-stone-outline"
                onClick={() => navigate("/reserve", { state: { bookingMode: "services" } })}
              >
                Book Services Only
              </button>
              <button
                type="button"
                className="btn-espresso"
                onClick={() => navigate("/reserve", { state: { bookingMode: "both" } })}
              >
                Book Room + Services <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="row g-4">
            {services.map((svc) => (
              <div key={svc.id} className="col-md-6 col-lg-4">
                <article className="soneva-card h-100 d-flex flex-column">
                  <div className="soneva-media">
                    <img
                      {...getCardImageProps(svc.image)}
                      alt={`${svc.name} facility at Mulberry Homestays in Bailpokhra, Ramnagar`}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="soneva-tag">Homestay Service</span>
                    <div className="soneva-rate-chip">
                      {formatPrice(svc.price)}{" "}
                      <small>/ {svc.perPerson ? "Person" : "Session"}</small>
                    </div>
                  </div>
                  <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                    <div>
                      <h3 className="font-serif fs-4 text-ink mb-2">{svc.name}</h3>
                      <p className="text-secondary-stone small mb-4">{svc.detail}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-espresso w-100 py-2"
                      onClick={() => handleReserveService(svc.id)}
                    >
                      Book {svc.name} <ArrowRight size={14} />
                    </button>
                  </div>
                </article>
              </div>
            ))}

            {/* Policy Note Card balancing the 6th grid slot cleanly */}
            <div className="col-md-6 col-lg-4">
              <div className="soneva-card h-100 p-4 p-md-5 d-flex flex-column justify-content-between" style={{ backgroundColor: "var(--bg-sand)" }}>
                <div>
                  <div className="d-inline-flex align-items-center gap-2 x-small fw-bold text-uppercase tracking-wide text-accent mb-3">
                    <Info size={15} /> Rate &amp; Booking Notes
                  </div>
                  <h3 className="font-serif fs-3 text-ink mb-3">Transparent Homestay Policy</h3>
                  <ul className="list-unstyled d-flex flex-column gap-2 small text-secondary-stone mb-4">
                    <li>• Rates are per night / per person, inclusive of applicable taxes.</li>
                    <li>• Extra persons, food, and extra services may be charged additionally.</li>
                    <li>• Prior booking is recommended for parties, events, and conference room.</li>
                    <li>• Direct confirmation via WhatsApp ({CONTACT_INFO.whatsappDisplay}) or 30-second Quick Enquiry.</li>
                  </ul>
                </div>
                <Link to="/gallery" className="btn-stone-outline w-100">
                  View Rate &amp; Menu Posters <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Corbett Safaris & Weekly Homestyle Dining Showcase */}
      <section className="section-pad bg-sand">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-6">
              <div className="soneva-card h-100 d-flex flex-column">
                <div className="soneva-media">
                  <img
                    {...getCardImageProps(
                      "/images/homestay-exterior.webp",
                      "(max-width: 991px) 92vw, 540px"
                    )}
                    alt="Mulberry Homestay Corbett Gateway"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="soneva-tag">Corbett Safari Gateway</span>
                </div>
                <div className="p-4 p-md-5 d-flex flex-column flex-grow-1 justify-content-between">
                  <div>
                    <div className="x-small text-accent fw-bold d-inline-flex align-items-center gap-1 mb-2">
                      <Compass size={14} /> Ramnagar · Dhikala · Bijrani · Jhirna
                    </div>
                    <h3 className="font-serif fs-3 text-ink mb-2">
                      Peaceful Stay Near Jim Corbett Gates
                    </h3>
                    <p className="text-secondary-stone small mb-4">
                      Stay in serene 1 BHK or 2 BHK suites, private A.C./Non-A.C. rooms, or single beds just 15 minutes from Ramnagar&apos;s safari gates, with permit coordination and morning breakfast support.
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
                  <img
                    {...getCardImageProps(
                      "/images/dining-terrace.webp",
                      "(max-width: 991px) 92vw, 540px"
                    )}
                    alt="Fairy-Lit Veranda Dining Terrace"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="soneva-tag">Home-Style Meals &amp; Self Kitchen</span>
                </div>
                <div className="p-4 p-md-5 d-flex flex-column flex-grow-1 justify-content-between">
                  <div>
                    <div className="x-small text-accent fw-bold d-inline-flex align-items-center gap-1 mb-2">
                      <Utensils size={14} /> Monday – Sunday Menu &amp; Kitchen
                    </div>
                    <h3 className="font-serif fs-3 text-ink mb-2">
                      Cook Yourself or Enjoy Our Weekly Menu
                    </h3>
                    <p className="text-secondary-stone small mb-4">
                      Order daily home-style breakfasts, Kumaoni dals, parathas, and sabzis on our fairy-lit terrace, or cook freely inside your Family BHK modular self-kitchen.
                    </p>
                  </div>
                  <Link to="/dining" className="btn-stone-outline align-self-start">
                    View Weekly Menu &amp; Kitchen <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Spaces by Role + Guest Impressions + Direct Desk */}
      <section className="section-pad bg-linen">
        <div className="container">
          <div className="row align-items-end mb-4">
            <div className="col-lg-7">
              <span className="eyebrow-label">Spaces Managed by Role</span>
              <h2 className="editorial-heading">
                Inside <em>Mulberry Homestay.</em>
              </h2>
            </div>
            <div className="col-lg-5 text-lg-end mt-2 mt-lg-0">
              <Link to="/gallery" className="btn-stone-outline">
                Open Full Photo Gallery <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="row g-4 pb-5 mb-5 border-bottom" style={{ borderColor: "var(--line)" }}>
            {gateways.map((item) => (
              <div key={item.to + item.title} className="col-md-6 col-lg-3">
                <Link to={item.to} className="soneva-card h-100 d-flex flex-column text-decoration-none">
                  <div className="soneva-media">
                    <img
                      {...getCardImageProps(
                        item.image,
                        "(max-width: 767px) 92vw, (max-width: 991px) 46vw, 310px"
                      )}
                      alt={`${item.title} at Mulberry Homestays Bailpokhra, Ramnagar`}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                    <div>
                      <div className="x-small text-accent fw-bold mb-1">{item.subtitle}</div>
                      <h3 className="font-serif fs-5 text-ink mb-2">{item.title}</h3>
                      <p className="x-small text-secondary-stone mb-3">{item.desc}</p>
                    </div>
                    <div className="x-small fw-bold text-accent d-inline-flex align-items-center gap-1">
                      Explore <ArrowRight size={13} />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          <GuestReviewsSection />

          {/* Local Travel Guide Strip */}
          <div className="py-5 mb-5 border-bottom" style={{ borderColor: "var(--line)" }}>
            <div className="row align-items-end mb-4">
              <div className="col-lg-8">
                <span className="eyebrow-label">Local Insights</span>
                <h2 className="editorial-heading">
                  Ramnagar &amp; Jim Corbett <em>Travel Guides.</em>
                </h2>
              </div>
              <div className="col-lg-4 text-lg-end mt-2 mt-lg-0">
                <Link to="/guide" className="btn-stone-outline">
                  Read All Guides <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className="row g-4">
              {TRAVEL_GUIDES.slice(0, 3).map((post) => (
                <div key={post.slug} className="col-md-4">
                  <Link
                    to={`/guide/${post.slug}`}
                    className="soneva-card h-100 d-flex flex-column text-decoration-none"
                  >
                    <div className="soneva-media">
                      <img
                        {...getCardImageProps(post.image)}
                        alt={post.imageAlt}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="soneva-tag">{post.category}</span>
                    </div>
                    <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                      <div>
                        <div className="x-small text-muted-stone mb-1">{post.readingTime}</div>
                        <h3 className="font-serif fs-5 text-ink mb-2">{post.title}</h3>
                        <p className="x-small text-secondary-stone mb-3">{post.excerpt}</p>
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

          <LocalFaqSection />

          <div className="p-4 p-md-5 rounded border bg-paper d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4" style={{ borderColor: "var(--line)" }}>
            <div>
              <span className="eyebrow-label mb-1">Direct Enquiry &amp; WhatsApp Desk</span>
              <h2 className="font-serif fs-2 text-ink mb-1">
                Send a Quick Booking Enquiry in 30 Seconds
              </h2>
              <p className="small text-secondary-stone mb-0">
                Rooms from {formatPrice(800)}/night &amp; standalone event bookings — automatic email sent to our desk plus instant WhatsApp reply at {CONTACT_INFO.whatsappDisplay}.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2 flex-shrink-0">
              <a
                href={HOTEL_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-stone-outline"
                onClick={() =>
                  trackEvent("directions_click", {
                    source_section: "home_cta",
                    destination: "Mulberry Homestay, Corbett",
                  })
                }
              >
                <MapPin size={14} /> Google Maps
              </a>
              <Link to="/concierge" className="btn-stone-outline">
                <Sparkles size={14} /> AI Concierge
              </Link>
              <a
                href={`https://wa.me/${getOwnerWhatsappNumber()}?text=${encodeURIComponent("Hello Mulberry Homestay, Corbett, I would like to inquire about rooms or homestay services.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-subtle"
                onClick={() => trackEvent("whatsapp_click", { source_section: "home_cta" })}
              >
                <MessageCircle size={14} /> Owner WhatsApp
              </a>
              <Link to="/feedback" className="btn-stone-outline">
                <Star size={14} /> Leave a Review
              </Link>
              <Link to="/reserve" className="btn-espresso">
                Quick Enquiry <ArrowRight size={14} />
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
