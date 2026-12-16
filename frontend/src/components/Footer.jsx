import React, { useState } from "react";
import { MapPin, Phone, MessageCircle, Mail, Check, Shield, ExternalLink } from "lucide-react";
import { getOwnerWhatsappNumber, subscribeNewsletter, HOTEL_INFO } from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { trackEvent } from "../utils/analytics";
import { Link } from "../context/RouterContext";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const whatsappNum = getOwnerWhatsappNumber();
  const [invitedMsg, setInvitedMsg] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState("");
  const [email, setEmail] = useState("");

  async function handleJoin(e) {
    e.preventDefault();
    if (!email.trim() || subscribing) return;
    setSubscribeError("");
    setSubscribing(true);
    try {
      const res = await subscribeNewsletter(email);
      setInvitedMsg(res.message || "Added to seasonal retreat notes.");
      setEmail("");
    } catch (err) {
      setSubscribeError(err.message || "Unable to subscribe right now.");
    } finally {
      setSubscribing(false);
    }
  }

  return (
    <footer className="site-footer" id="contact">
      <div className="container py-5">
        <div className="row g-5 pb-5 border-bottom" style={{ borderColor: "var(--line-dark)" }}>
          <div className="col-lg-4 col-md-6">
            <div className="mb-3">
              <span className="brand-wordmark text-white">MULBERRY</span>
              <span className="brand-tagline text-light-muted">Homestay · Ramnagar</span>
            </div>
            <p className="x-small text-light-muted mb-4" style={{ maxWidth: "300px" }}>
              Comfortable family BHK suites with self-kitchen, private rooms, indoor swimming pool, and event halls in Bailpokhra, Ramnagar.
            </p>
            {invitedMsg ? (
              <div className="x-small text-white d-inline-flex align-items-center gap-2">
                <Check size={14} /> {invitedMsg}
              </div>
            ) : (
              <div>
                <form className="d-flex gap-2" onSubmit={handleJoin}>
                  <label htmlFor="footer-newsletter-email" className="visually-hidden">
                    Email for seasonal offers
                  </label>
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    required
                    disabled={subscribing}
                    placeholder="Email for seasonal offers"
                    className="footer-newsletter-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSubscribeError("");
                    }}
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="btn-hero-light py-1 px-3 text-nowrap"
                  >
                    {subscribing ? "..." : "Join"}
                  </button>
                </form>
                {subscribeError && (
                  <div className="x-small text-warning mt-1">{subscribeError}</div>
                )}
              </div>
            )}
          </div>

          <div className="col-lg-2 col-md-6">
            <div className="x-small text-uppercase tracking-wide text-white mb-3">Explore</div>
            <ul className="list-unstyled d-flex flex-column gap-1">
              <li><Link to="/" className="footer-item">Home</Link></li>
              <li><Link to="/suites" className="footer-item">Rooms &amp; Services</Link></li>
              <li><Link to="/experiences" className="footer-item">Experiences &amp; Pool</Link></li>
              <li><Link to="/attractions" className="footer-item">Explore Nearby</Link></li>
              <li><Link to="/dining" className="footer-item">Kitchen &amp; Weekly Menu</Link></li>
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
              <li>
                <Link to="/admin" className="footer-item d-inline-flex align-items-center gap-1">
                  <Shield size={12} /> Staff &amp; Owner Desk
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <div className="x-small text-uppercase tracking-wide text-white mb-3">Contact</div>
            <div className="d-flex flex-column gap-2 x-small text-light-muted">
              <a
                href={HOTEL_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-item d-inline-flex align-items-start gap-2"
                onClick={() =>
                  trackEvent("directions_click", {
                    source_section: "footer_address",
                    destination: "Mulberry Homestay",
                  })
                }
              >
                <MapPin size={14} className="flex-shrink-0 mt-1" />
                <span>{CONTACT_INFO.location}</span>
              </a>
              <a
                href={HOTEL_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-item d-inline-flex align-items-center gap-2 text-white"
                onClick={() =>
                  trackEvent("directions_click", {
                    source_section: "footer_maps_cta",
                    destination: CONTACT_INFO.businessName,
                  })
                }
              >
                <ExternalLink size={13} /> Open Location on Google Maps
              </a>
              <a
                href={CONTACT_INFO.telUrl}
                className="footer-item d-inline-flex align-items-center gap-2"
                onClick={() => trackEvent("phone_call_click", { source_section: "footer" })}
              >
                <Phone size={14} /> {CONTACT_INFO.phoneDisplay}
              </a>
              <a
                href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hello ${CONTACT_INFO.businessName}, I would like to inquire about reservations.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-item d-inline-flex align-items-center gap-2"
                onClick={() => trackEvent("whatsapp_click", { source_section: "footer" })}
              >
                <MessageCircle size={14} /> WhatsApp Concierge
              </a>
              <a href={CONTACT_INFO.mailtoUrl} className="footer-item d-inline-flex align-items-center gap-2">
                <Mail size={14} /> {CONTACT_INFO.email}
              </a>
            </div>
          </div>
        </div>

        <div className="pt-4 d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 x-small text-light-muted">
          <div>© {currentYear} {CONTACT_INFO.businessName} · Inclusive of applicable taxes</div>
          <div>Ramnagar · Nainital · Uttarakhand</div>
        </div>
      </div>
    </footer>
  );
}
