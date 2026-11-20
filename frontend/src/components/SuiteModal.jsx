import React from "react";
import { Check, X, Sparkles, Users, Maximize2, ShieldCheck, ArrowRight } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";

export default function SuiteModal({ suite, onClose, onSelectSuite }) {
  if (!suite) return null;
  const { formatPrice } = useCurrency();

  return (
    <div className="luxury-modal-backdrop" onClick={onClose}>
      <div 
        className="luxury-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button 
          className="luxury-modal-close" 
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>

        <div className="row g-0">
          <div className="col-lg-6">
            <div className="luxury-modal-image-wrap">
              <img 
                src={suite.image_url || "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1000&auto=format&fit=crop&q=80"} 
                alt={suite.name} 
                className="luxury-modal-img"
              />
              <div className="luxury-modal-img-overlay">
                <span className="gold-badge">SANCTUARY SUITE</span>
                <span className="price-tag">{formatPrice(suite.price_per_night)} <small>/ night</small></span>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="luxury-modal-body">
              <div className="eyebrow-luxury">MULBERRY PRIVATE RESERVE</div>
              <h2 className="luxury-modal-title">{suite.name}</h2>
              <p className="luxury-modal-desc">{suite.description}</p>

              <div className="luxury-modal-specs">
                <div className="spec-item">
                  <Users size={16} className="gold-text" />
                  <span>Up to {suite.max_guests} Guests</span>
                </div>
                <div className="spec-item">
                  <Maximize2 size={16} className="gold-text" />
                  <span>{suite.size || "750+ sq. ft."}</span>
                </div>
                <div className="spec-item">
                  <ShieldCheck size={16} className="gold-text" />
                  <span>Personal Butler</span>
                </div>
              </div>

              <div className="amenities-title">Included Suite Luxuries</div>
              <div className="luxury-modal-amenities">
                {suite.amenities && suite.amenities.map((item, i) => (
                  <div key={i} className="amenity-pill">
                    <Check size={14} className="gold-text" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="vip-perks-box">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <Sparkles size={16} className="gold-text" />
                  <strong className="gold-text text-uppercase tracking-wider small">VIP Reservation Privileges</strong>
                </div>
                <ul className="mb-0 ps-3 small text-muted-luxury">
                  <li>Complimentary arrival high tea at The Orchard Lounge</li>
                  <li>Priority Corbett Wildlife Safari permit desk coordination</li>
                  <li>Complimentary breakfast with organic local mountain produce</li>
                </ul>
              </div>

              <div className="luxury-modal-actions">
                <button 
                  className="btn btn-luxury-gold w-100"
                  onClick={() => {
                    onSelectSuite(suite);
                    onClose();
                  }}
                >
                  Reserve This Suite <ArrowRight size={16} className="ms-2" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
