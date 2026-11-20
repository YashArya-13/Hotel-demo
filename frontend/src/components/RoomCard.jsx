import React from "react";
import { Users, Maximize2, ArrowUpRight, Sparkles, Eye } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";

export default function RoomCard({ room, onEnquire, onViewDetails }) {
  const fallbackImg = "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1000&auto=format&fit=crop&q=80";
  const { formatPrice } = useCurrency();

  return (
    <article className="luxury-room-card h-100 d-flex flex-column">
      <div className="room-media-wrap">
        <img 
          src={room.image_url || fallbackImg} 
          alt={room.name} 
          className="room-img"
          loading="lazy"
        />
        <div className="room-media-overlay"></div>
        <span className="room-badge-luxury">
          {room.category || "LUXURY SUITE"}
        </span>
        <div className="room-price-floating">
          <span className="amount">{formatPrice(room.price_per_night)}</span>
          <span className="per-night">/ night</span>
        </div>
      </div>

      <div className="room-card-body d-flex flex-column flex-grow-1 p-4">
        <div className="d-flex justify-content-between align-items-center text-muted-luxury small mb-2">
          <span className="d-flex align-items-center gap-1">
            <Users size={14} className="gold-text" />
            <span>Up to {room.max_guests} Guests</span>
          </span>
          <span className="d-flex align-items-center gap-1">
            <Maximize2 size={14} className="gold-text" />
            <span>{room.size || "650+ sq. ft."}</span>
          </span>
        </div>

        <h3 className="room-card-title">{room.name}</h3>
        <p className="room-card-description flex-grow-1">
          {room.description || "A serene sanctuary featuring bespoke teak furnishings and panoramic views of the Ramnagar forest canopy."}
        </p>

        {room.amenities && room.amenities.length > 0 && (
          <div className="room-amenities-tags mb-3">
            {room.amenities.slice(0, 4).map((item, idx) => (
              <span key={idx} className="amenity-tag">
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="room-card-actions pt-3 mt-auto d-flex align-items-center gap-2">
          <button 
            type="button"
            className="btn btn-luxury-outline-dark btn-sm flex-grow-1"
            onClick={() => onViewDetails(room)}
          >
            <Eye size={14} className="me-1" /> View Suite
          </button>
          <button 
            type="button"
            className="btn btn-luxury-gold btn-sm flex-grow-1"
            onClick={() => onEnquire(room.id)}
          >
            Reserve <ArrowUpRight size={14} className="ms-1" />
          </button>
        </div>
      </div>
    </article>
  );
}
