import React, { useState } from "react";
import { MessageCircle, Phone, Calendar, MapPin, X, ChevronUp, Sparkles, Compass, Bot } from "lucide-react";

export default function ConciergeWidget({ onOpenAiChat }) {
  const [open, setOpen] = useState(false);
  const whatsappNum = (import.meta.env.VITE_HOTEL_WHATSAPP || "919548814363").replace(/\D/g, "");

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth" });
    setOpen(false);
  };

  return (
    <aside className="concierge-speed-dial" aria-label="VIP Concierge Quick Actions">
      {/* Floating Speed Dial Card */}
      {open && (
        <div className="speed-dial-panel shadow-luxury">
          <div className="panel-header d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <div className="crest-badge-tiny">M</div>
              <div>
                <strong className="d-block text-white font-serif small">VIP CONCIERGE DESK</strong>
                <span className="x-small text-gold-light">Live Assistance · Ramnagar</span>
              </div>
            </div>
            <button className="close-btn" onClick={() => setOpen(false)} aria-label="Close concierge panel">
              <X size={16} />
            </button>
          </div>

          <div className="panel-body p-3">
            {/* AI Concierge Chatbot */}
            <button
              onClick={() => {
                setOpen(false);
                if (onOpenAiChat) onOpenAiChat();
              }}
              className="speed-action-link ai-chat w-100 text-start"
            >
              <div className="action-icon">
                <Bot size={18} />
              </div>
              <div>
                <strong className="d-block">Ask AI Concierge</strong>
                <span className="x-small opacity-75">Instant answers on safari, dining & routes</span>
              </div>
            </button>

            {/* WhatsApp VIP */}
            <a
              href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent("Hello Mulberry Hotel Concierge, I would like to inquire about availability and VIP privileges.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="speed-action-link whatsapp mt-2"
            >
              <div className="action-icon">
                <MessageCircle size={18} />
              </div>
              <div>
                <strong className="d-block">WhatsApp Concierge</strong>
                <span className="x-small opacity-75">Chat directly with human staff</span>
              </div>
            </a>

            {/* Direct Call */}
            <a href="tel:+919548814363" className="speed-action-link phone mt-2">
              <div className="action-icon">
                <Phone size={18} />
              </div>
              <div>
                <strong className="d-block">Call Front Desk</strong>
                <span className="x-small opacity-75">+91 95488 14363 (24/7)</span>
              </div>
            </a>

            {/* Quick Reserve */}
            <button
              onClick={() => scrollToSection("reservation")}
              className="speed-action-link reserve mt-2 w-100 text-start"
            >
              <div className="action-icon">
                <Calendar size={18} />
              </div>
              <div>
                <strong className="d-block">Multi-Channel Reservation</strong>
                <span className="x-small opacity-75">Email, voucher & calendar integration</span>
              </div>
            </button>

            {/* Safari Explorer */}
            <button
              onClick={() => scrollToSection("safari-guide")}
              className="speed-action-link safari mt-2 w-100 text-start"
            >
              <div className="action-icon">
                <Compass size={18} />
              </div>
              <div>
                <strong className="d-block">Corbett Safari Tracker</strong>
                <span className="x-small opacity-75">Check tiger zone permits</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Main Trigger Floating Pill */}
      <button
        className={`speed-dial-trigger shadow-luxury ${open ? "open" : ""}`}
        onClick={() => setOpen(!open)}
        aria-label="Open Concierge speed dial"
      >
        <span className="pulse-ring"></span>
        <Sparkles size={16} className="gold-text me-2" />
        <span className="trigger-text">VIP Concierge</span>
        <ChevronUp size={16} className={`ms-2 chevron-rot ${open ? "rot" : ""}`} />
      </button>
    </aside>
  );
}
