import React, { useEffect } from "react";
import { Check, X, Users, Maximize2, ShieldCheck, ArrowRight } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";
import { resolveRoomImage } from "../services/hotelService";

export default function SuiteModal({ suite, onClose, onSelectSuite }) {
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!suite) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-surface"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="suite-modal-title"
      >
        <button
          type="button"
          autoFocus
          className="modal-close-btn"
          onClick={onClose}
          aria-label={`Close ${suite.name} details`}
        >
          <X size={17} />
        </button>

        <div className="row g-0">
          <div className="col-lg-6">
            <div className="position-relative h-100" style={{ minHeight: "320px" }}>
              <img
                src={resolveRoomImage(suite)}
                alt={suite.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
              <div
                className="position-absolute bottom-0 start-0 end-0 p-4 d-flex justify-content-between align-items-end text-white"
                style={{ background: "linear-gradient(180deg, transparent 0%, rgba(24, 22, 19, 0.86) 100%)" }}
              >
                <span className="x-small text-uppercase tracking-wide">{suite.category}</span>
                <span className="font-serif fs-3">
                  {formatPrice(suite.price_per_night)}{" "}
                  <small className="fs-6 opacity-75">/ night</small>
                </span>
              </div>
            </div>
          </div>

          <div className="col-lg-6 p-4 p-md-5">
            <span className="eyebrow-label">Mulberry Private Reserve</span>
            <h2 id="suite-modal-title" className="font-serif fs-1 text-ink mb-2">{suite.name}</h2>
            <p className="text-secondary-stone small mb-4">{suite.description}</p>

            <div className="d-flex flex-wrap gap-3 pb-3 mb-4 border-bottom small text-secondary-stone" style={{ borderColor: "var(--line)" }}>
              <span className="d-inline-flex align-items-center gap-1">
                <Users size={14} className="text-accent" /> Up to {suite.max_guests} Guests
              </span>
              <span className="d-inline-flex align-items-center gap-1">
                <Maximize2 size={14} className="text-accent" /> {suite.size}
              </span>
              <span className="d-inline-flex align-items-center gap-1">
                <ShieldCheck size={14} className="text-accent" /> Concierge Desk
              </span>
            </div>

            <div className="x-small text-uppercase tracking-wide text-muted-stone mb-2">
              Included Amenities
            </div>
            <div className="row g-2 mb-4">
              {suite.amenities?.map((item, i) => (
                <div key={i} className="col-6">
                  <div className="small text-secondary-stone d-flex align-items-center gap-2">
                    <Check size={13} className="text-accent flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="btn-espresso w-100"
              onClick={() => {
                onSelectSuite(suite);
                onClose();
              }}
            >
              Reserve This Suite <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
