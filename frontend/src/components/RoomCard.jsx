import React from "react";
import { Users, Maximize2, ArrowUpRight, Eye } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";
import { resolveRoomImage } from "../services/hotelService";
import { getCardImageProps } from "../utils/responsiveImage";

export default function RoomCard({ room, onEnquire, onViewDetails }) {
  const { formatPrice } = useCurrency();

  return (
    <article className="soneva-card h-100 d-flex flex-column">
      <div className="soneva-media">
        <img
          {...getCardImageProps(resolveRoomImage(room))}
          alt={`${room.name} (${room.size}) at Mulberry Homestay Ramnagar`}
          loading="lazy"
          decoding="async"
          style={{ objectPosition: "center 60%" }}
        />
        <span className="soneva-tag">{room.category || "Room"}</span>
        <div className="soneva-rate-chip">
          {formatPrice(room.price_per_night)} <small>/ night</small>
        </div>
      </div>

      <div className="p-4 d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-center x-small text-muted-stone mb-2">
          <span className="d-inline-flex align-items-center gap-1">
            <Users size={13} className="text-accent" /> Up to {room.max_guests} Guests
          </span>
          <span className="d-inline-flex align-items-center gap-1">
            <Maximize2 size={13} className="text-accent" /> {room.size}
          </span>
        </div>

        <h3 className="font-serif fs-4 mb-2 text-ink">{room.name}</h3>
        <p className="text-secondary-stone small mb-4 flex-grow-1">{room.description}</p>

        {room.amenities && room.amenities.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-4">
            {room.amenities.slice(0, 4).map((item, idx) => (
              <span key={idx} className="amenity-chip">
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="pt-3 border-top d-flex align-items-center gap-2 mt-auto" style={{ borderColor: "var(--line)" }}>
          <button
            type="button"
            className="btn-stone-outline flex-grow-1 py-2"
            onClick={() => onViewDetails(room)}
          >
            <Eye size={14} /> Details
          </button>
          <button
            type="button"
            className="btn-espresso flex-grow-1 py-2"
            onClick={() => onEnquire(room.id)}
          >
            Reserve <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}
