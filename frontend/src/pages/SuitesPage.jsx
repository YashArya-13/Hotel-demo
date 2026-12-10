import React, { useState } from "react";
import { ROOMS } from "../services/hotelService";
import { useRouter } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import RoomCard from "../components/RoomCard";
import SuiteModal from "../components/SuiteModal";

export default function SuitesPage() {
  const { navigate } = useRouter();
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedSuite, setSelectedSuite] = useState(null);

  const categories = ["All", "Garden View", "Forest Suite", "Private Villa", "Classic Room"];

  const filteredRooms = ROOMS.filter((r) => {
    if (activeCategory === "All") return true;
    if (r.category?.toLowerCase().includes(activeCategory.toLowerCase())) return true;
    if (r.name?.toLowerCase().includes(activeCategory.toLowerCase())) return true;
    return false;
  });

  function handleReserveRoom(roomId) {
    navigate(`/reserve?suite=${roomId}`, { state: { room_type: roomId } });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Suites & Villas"
        title="Sanctuaries of"
        highlight="Rest & Light."
        subtitle="Select your chamber, review amenities, or proceed directly to book."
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
                {cat === "All" ? "All Suites" : cat}
              </button>
            ))}
          </div>

          <div className="row g-4">
            {filteredRooms.map((room) => (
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
