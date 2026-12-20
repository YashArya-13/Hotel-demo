import React, { useEffect, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { ROOMS, SERVICE_CATALOG, fetchRooms, fetchServices } from "../services/hotelService";
import { useRouter } from "../context/RouterContext";
import { useCurrency } from "../context/CurrencyContext";
import PageHeader from "../components/PageHeader";
import RoomCard from "../components/RoomCard";
import SuiteModal from "../components/SuiteModal";
import { getCardImageProps } from "../utils/responsiveImage";

export default function SuitesPage() {
  const { navigate } = useRouter();
  const { formatPrice } = useCurrency();
  const [rooms, setRooms] = useState(ROOMS);
  const [services, setServices] = useState(SERVICE_CATALOG);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedSuite, setSelectedSuite] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchRooms(ROOMS), fetchServices(SERVICE_CATALOG)]).then(([liveRooms, liveServices]) => {
      if (!active) return;
      setRooms(liveRooms);
      setServices(liveServices);
    });
    return () => {
      active = false;
    };
  }, []);

  const categories = ["All", "Family BHK", "Private Rooms", "Budget & Sharing"];

  const filteredRooms = rooms.filter((r) => {
    if (activeCategory === "All") return true;
    return r.category === activeCategory;
  });

  function handleReserveRoom(roomId) {
    navigate(`/reserve?suite=${roomId}`, { state: { bookingMode: "room", room_type: roomId } });
  }

  function handleBookWithService(serviceId) {
    navigate("/reserve", { state: { bookingMode: "services", selectedServices: [serviceId] } });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Room Tariff & Packages"
        title="Rooms, Family BHKs &"
        highlight="Event Services."
        subtitle="A calm 10-room homestay property with transparent nightly rates from ₹800 sharing beds to ₹7,000 2-BHK family suites with Guests Self Kitchen."
      />

      <section className="section-pad bg-linen">
        <div className="container">
          <div className="d-flex flex-wrap gap-2 mb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-tab ${activeCategory === cat ? "active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat === "All" ? "All Categories (10 Rooms)" : cat}
              </button>
            ))}
          </div>

          <div className="row g-4 mb-5">
            {filteredRooms.map((room) => (
              <div key={room.id} className="col-lg-4 col-md-6">
                <RoomCard
                  room={room}
                  onEnquire={handleReserveRoom}
                  onViewDetails={(r) => setSelectedSuite(r)}
                />
              </div>
            ))}
          </div>

          {/* Official Services & Charges */}
          <div id="services-tariff" className="pt-5 border-top" style={{ borderColor: "var(--line)" }}>
            <div className="row align-items-end mb-4">
              <div className="col-lg-7">
                <span className="eyebrow-label">Services &amp; Event Venues in Ramnagar</span>
                <h2 className="editorial-heading">
                  Indoor Pool, Birthday &amp; <em>Party Hall Venues.</em>
                </h2>
              </div>
              <div className="col-lg-5 text-lg-end mt-2 mt-lg-0">
                <span className="x-small text-muted-stone">
                  Prior booking recommended for events &amp; conference room. Inclusive of applicable taxes.
                </span>
              </div>
            </div>

            <div className="row g-4">
              {services.map((svc) => (
                <div key={svc.id} className="col-md-6 col-lg-4">
                  <div className="soneva-card h-100 d-flex flex-column">
                    <div className="soneva-media">
                      <img
                        {...getCardImageProps(svc.image)}
                        alt={`${svc.name} space at Mulberry Homestays Bailpokhra, Ramnagar`}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="soneva-rate-chip">
                        {formatPrice(svc.price)}{" "}
                        <small>/ {svc.perPerson ? "person" : "event"}</small>
                      </div>
                    </div>
                    <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                      <div>
                        <h3 className="font-serif fs-4 text-ink mb-1">{svc.name}</h3>
                        <p className="small text-secondary-stone mb-3">{svc.detail}</p>
                      </div>
                      <button
                        type="button"
                        className="btn-stone-outline w-100"
                        onClick={() => handleBookWithService(svc.id)}
                      >
                        <Sparkles size={13} /> Book Service Only <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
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
