import React, { useState, useEffect } from "react";
import { Phone, MessageCircle, Menu, X, Calendar, Compass, Sun, Globe, Bot } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";
import SoundscapePlayer from "./SoundscapePlayer";

export default function Navbar({ onBookClick, onOpenAiChat }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currency, changeCurrency, currencies } = useCurrency();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: "The Reserve", href: "#about" },
    { label: "Suites", href: "#suites" },
    { label: "Estate Map", href: "#estate-map" },
    { label: "Corbett Safari", href: "#safari-guide" },
    { label: "Retreats", href: "#packages" },
    { label: "Fine Dining", href: "#dining" },
    { label: "Soma Spa", href: "#wellness" },
    { label: "Gallery", href: "#gallery" },
    { label: "FAQs", href: "#faq" },
  ];

  const whatsappNum = (import.meta.env.VITE_HOTEL_WHATSAPP || "919548814363").replace(/\D/g, "");

  return (
    <header className={`luxury-header-wrapper ${scrolled ? "scrolled" : ""}`}>
      {/* Top Concierge & Ambient Bar */}
      <div className="top-concierge-bar d-none d-lg-block">
        <div className="container d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-3 top-bar-left">
            <span className="d-flex align-items-center gap-1">
              <Sun size={13} className="gold-text" />
              <span>Ramnagar, Uttarakhand · 24°C Sunny · Corbett Foothills</span>
            </span>
            <span className="divider-dot">·</span>
            <SoundscapePlayer />
          </div>

          <div className="d-flex align-items-center gap-3 top-bar-right">
            {/* Currency Switcher */}
            <div className="currency-selector-wrap d-flex align-items-center gap-1">
              <Globe size={13} className="gold-text" />
              <select
                className="currency-dropdown"
                value={currency.code}
                onChange={(e) => changeCurrency(e.target.value)}
                aria-label="Select Currency"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <span className="divider-dot">·</span>

            {/* AI Concierge Trigger */}
            <button
              onClick={onOpenAiChat}
              className="top-link d-flex align-items-center gap-1"
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--gold)" }}
            >
              <Bot size={13} />
              <span>Ask AI Concierge</span>
            </button>

            <span className="divider-dot">·</span>

            <a href="tel:+919548814363" className="top-link">
              <Phone size={13} className="gold-text me-1" />
              <span>+91 95488 14363</span>
            </a>

            <a
              href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent("Hello Mulberry Hotel Concierge, I would like to inquire about reservations.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="top-link text-whatsapp"
            >
              <MessageCircle size={13} className="me-1" />
              <span>VIP WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Glassmorphic Navigation */}
      <nav className="navbar navbar-expand-lg luxury-navbar">
        <div className="container">
          {/* Brand Crest */}
          <a className="navbar-brand d-flex align-items-center gap-3" href="#home">
            <div className="brand-crest">
              <span className="crest-letter">M</span>
            </div>
            <div className="brand-typography">
              <span className="brand-title">MULBERRY</span>
              <span className="brand-subtitle">HOTEL & RESERVE · CORBETT</span>
            </div>
          </a>

          {/* Mobile Toggler */}
          <button
            className="navbar-toggler luxury-toggler"
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={26} /> : <Menu size={26} />}
          </button>

          {/* Desktop Nav Links */}
          <div className={`collapse navbar-collapse ${mobileOpen ? "show mobile-luxury-menu" : ""}`}>
            <ul className="navbar-nav mx-auto mb-2 mb-lg-0">
              {navLinks.map((link) => (
                <li className="nav-item" key={link.label}>
                  <a
                    className="nav-link luxury-nav-link"
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="d-flex align-items-center gap-2">
              <a
                href="#reservation"
                className="btn btn-luxury-gold nav-reserve-btn"
                onClick={() => {
                  setMobileOpen(false);
                  if (onBookClick) onBookClick();
                }}
              >
                <Calendar size={14} className="me-2" />
                Reserve
              </a>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
