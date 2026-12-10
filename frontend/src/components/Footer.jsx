import React, { useState } from "react";
import { MapPin, Phone, MessageCircle, Mail, Check } from "lucide-react";
import { getOwnerWhatsappNumber } from "../services/hotelService";
import { Link } from "../context/RouterContext";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const whatsappNum = getOwnerWhatsappNumber();
  const [invited, setInvited] = useState(false);
  const [email, setEmail] = useState("");

  function handleJoin(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setInvited(true);
    setEmail("");
  }

  return (
    <footer className="site-footer" id="contact">
      <div className="container py-5">
        <div className="row g-5 pb-5 border-bottom" style={{ borderColor: "var(--line-dark)" }}>
          <div className="col-lg-4 col-md-6">
            <div className="mb-3">
              <span className="brand-wordmark text-white">MULBERRY</span>
              <span className="brand-tagline text-light-muted">Ramnagar · Jim Corbett</span>
            </div>
            <p className="x-small text-light-muted mb-4" style={{ maxWidth: "300px" }}>
              A calm boutique stay surrounded by open lawns in Bailpokhra, 15 minutes from Corbett National Park.
            </p>
            {invited ? (
              <div className="x-small text-white d-inline-flex align-items-center gap-2">
                <Check size={14} /> Added to seasonal retreat notes.
              </div>
            ) : (
              <form className="d-flex gap-2" onSubmit={handleJoin}>
                <input
                  type="email"
                  required
                  placeholder="Email for seasonal offers"
                  className="footer-newsletter-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="submit" className="btn-hero-light py-1 px-3 text-nowrap">
                  Join
                </button>
              </form>
            )}
          </div>

          <div className="col-lg-2 col-md-6">
            <div className="x-small text-uppercase tracking-wide text-white mb-3">Explore</div>
            <ul className="list-unstyled d-flex flex-column gap-1">
              <li><Link to="/" className="footer-item">Home</Link></li>
              <li><Link to="/suites" className="footer-item">Suites &amp; Villas</Link></li>
              <li><Link to="/experiences" className="footer-item">Experiences</Link></li>
              <li><Link to="/dining" className="footer-item">Dining &amp; Kitchen</Link></li>
              <li><Link to="/gallery" className="footer-item">Photo Gallery</Link></li>
              <li><Link to="/reserve" className="footer-item">Reserve Stay</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <div className="x-small text-uppercase tracking-wide text-white mb-3">Practicalities</div>
            <ul className="list-unstyled d-flex flex-column gap-1">
              <li><Link to="/experiences?tab=safaris" className="footer-item">Corbett Safari Permits</Link></li>
              <li><Link to="/experiences?tab=grounds" className="footer-item">Estate Grounds Map</Link></li>
              <li><Link to="/concierge" className="footer-item">AI Concierge &amp; FAQs</Link></li>
              <li><Link to="/reserve" className="footer-item">Direct Folio Voucher</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <div className="x-small text-uppercase tracking-wide text-white mb-3">Contact</div>
            <div className="d-flex flex-column gap-2 x-small text-light-muted">
              <div className="d-flex align-items-start gap-2">
                <MapPin size={14} className="flex-shrink-0 mt-1" />
                <span>Bailpokhra, Ramnagar, Uttarakhand 244715</span>
              </div>
              <a href="tel:+919548814363" className="footer-item d-inline-flex align-items-center gap-2">
                <Phone size={14} /> +91 95488 14363
              </a>
              <a
                href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent("Hello Mulberry Hotel Owner, I would like to inquire about reservations.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-item d-inline-flex align-items-center gap-2"
              >
                <MessageCircle size={14} /> WhatsApp Concierge
              </a>
              <a href="mailto:concierge@mulberryhotel.com" className="footer-item d-inline-flex align-items-center gap-2">
                <Mail size={14} /> concierge@mulberryhotel.com
              </a>
            </div>
          </div>
        </div>

        <div className="pt-4 d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 x-small text-light-muted">
          <div>© {currentYear} Mulberry Hotel &amp; Private Reserve</div>
          <div>Ramnagar · Uttarakhand</div>
        </div>
      </div>
    </footer>
  );
}
