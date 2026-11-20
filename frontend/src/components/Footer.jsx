import React from "react";
import { MapPin, Phone, MessageCircle, Mail, Instagram, Compass, Award } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const whatsappNum = (import.meta.env.VITE_HOTEL_WHATSAPP || "919548814363").replace(/\D/g, "");

  return (
    <footer className="luxury-footer" id="contact">
      {/* Newsletter / Exclusive invitations band */}
      <div className="footer-privileges-band">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <span className="gold-text text-uppercase tracking-wider small d-block mb-1">
                PRIVATE MEMBER PRIVILEGES
              </span>
              <h3 className="font-serif text-white mb-2">
                Join the Mulberry Society
              </h3>
              <p className="text-muted-luxury small mb-0">
                Receive confidential invitations to seasonal wildlife expeditions, starlit jazz festivals, and private villa releases in Corbett.
              </p>
            </div>
            <div className="col-lg-6">
              <form className="d-flex gap-2" onSubmit={(e) => { e.preventDefault(); alert("Thank you. You have been added to the private guest invitations registry."); }}>
                <input 
                  type="email" 
                  required
                  placeholder="Enter your private email" 
                  className="luxury-input flex-grow-1"
                />
                <button type="submit" className="btn btn-luxury-gold text-nowrap">
                  Request Invitation
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="container py-5">
        <div className="row g-5">
          {/* Brand Col */}
          <div className="col-lg-4 col-md-6">
            <div className="footer-brand-wrap mb-3">
              <div className="brand-crest">
                <span className="crest-letter">M</span>
              </div>
              <div className="brand-typography">
                <span className="brand-title">MULBERRY</span>
                <span className="brand-subtitle">HOTEL & RESERVE · RAMNAGAR</span>
              </div>
            </div>
            <p className="footer-lead-text">
              An untamed sanctuary of stillness, architectural grace, and bespoke hospitality nestled at the gateway to Jim Corbett National Park.
            </p>
            <div className="d-flex align-items-center gap-3 mt-4 text-muted-luxury">
              <div className="award-emblem-small">
                <Award size={18} className="gold-text" />
              </div>
              <span className="small">Condé Nast Traveler Nominee · Luxury Eco-Sanctuary</span>
            </div>
          </div>

          {/* Quick links */}
          <div className="col-lg-2 col-md-6">
            <h5 className="footer-heading">THE RESERVE</h5>
            <ul className="footer-nav-list">
              <li><a href="#about">The Estate & Heritage</a></li>
              <li><a href="#suites">Suites & Private Villas</a></li>
              <li><a href="#dining">Gastronomy & Lounge</a></li>
              <li><a href="#wellness">Soma Ayurveda Spa</a></li>
              <li><a href="#experiences">Corbett Tiger Safari</a></li>
            </ul>
          </div>

          {/* Guest Services */}
          <div className="col-lg-3 col-md-6">
            <h5 className="footer-heading">GUEST PRIVILEGES</h5>
            <ul className="footer-nav-list">
              <li><a href="#reservation">VIP Reservation Desk</a></li>
              <li><a href="#faq">Helipad & Chauffeur Transfer</a></li>
              <li><a href="#dining">Private In-Villa Chef</a></li>
              <li><a href="#faq">Safari Permit Desk</a></li>
              <li><a href="#faq">Concierge FAQs</a></li>
            </ul>
          </div>

          {/* Concierge & Address */}
          <div className="col-lg-3 col-md-6">
            <h5 className="footer-heading">CONCIERGE & FIND US</h5>
            <div className="footer-contact-info">
              <p className="d-flex align-items-start gap-2">
                <MapPin size={17} className="gold-text flex-shrink-0 mt-1" />
                <span>Bailpokhra, Ramnagar, Nainital District, Uttarakhand, 244715, India</span>
              </p>
              <p className="d-flex align-items-center gap-2">
                <Phone size={17} className="gold-text flex-shrink-0" />
                <a href="tel:+919548814363" className="hover-gold">+91 95488 14363</a>
              </p>
              <p className="d-flex align-items-center gap-2">
                <MessageCircle size={17} className="gold-text flex-shrink-0" />
                <a 
                  href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent("Hello Mulberry Hotel Concierge, I would like to inquire about reservations.")}`}
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover-gold"
                >
                  WhatsApp VIP Concierge
                </a>
              </p>
              <p className="d-flex align-items-center gap-2">
                <Mail size={17} className="gold-text flex-shrink-0" />
                <a href="mailto:concierge@mulberryhotel.com" className="hover-gold">concierge@mulberryhotel.com</a>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="footer-bottom-bar mt-5 pt-4 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
          <div className="small text-muted-luxury">
            © {currentYear} Mulberry Hotel & Private Reserve. All rights reserved.
          </div>
          <div className="footer-legal-links d-flex gap-4 small text-muted-luxury">
            <a href="#privacy">Privacy Policy</a>
            <span>·</span>
            <a href="#terms">Terms of Stay</a>
            <span>·</span>
            <a href="#cancellation">Cancellation Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
