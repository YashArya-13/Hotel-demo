import React, { useEffect, useState } from "react";
import { MessageCircle, Phone, Calendar, X, ChevronUp, Sparkles, Compass, Bot } from "lucide-react";
import { getOwnerWhatsappNumber } from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { useRouter } from "../context/RouterContext";

export default function ConciergeWidget({ onOpenAiChat }) {
  const [open, setOpen] = useState(false);
  const { navigate } = useRouter();
  const whatsappNum = getOwnerWhatsappNumber();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <aside className="concierge-float" aria-label="Concierge Quick Actions">
      {open && (
        <div id="concierge-quick-menu" className="concierge-popover">
          <div className="d-flex justify-content-between align-items-center p-3 border-bottom bg-linen" style={{ borderColor: "var(--line)" }}>
            <div>
              <div className="x-small fw-semibold text-ink tracking-wide">CONCIERGE</div>
              <div className="x-small text-muted-stone">Ramnagar Front Desk</div>
            </div>
            <button
              type="button"
              className="border-0 bg-transparent text-ink p-1"
              onClick={() => setOpen(false)}
              aria-label="Close concierge menu"
            >
              <X size={15} />
            </button>
          </div>

          <div className="p-2 d-flex flex-column gap-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (onOpenAiChat) onOpenAiChat();
              }}
              className="concierge-popover-item"
            >
              <Bot size={16} className="text-accent flex-shrink-0" />
              <div>
                <div className="small fw-medium">Quick AI Concierge</div>
                <div className="x-small text-muted-stone">Instant stay &amp; safari answers</div>
              </div>
            </button>

            <a
              href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hello ${CONTACT_INFO.businessName}, I would like to inquire about availability.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="concierge-popover-item"
            >
              <MessageCircle size={16} style={{ color: "#1e7e45" }} className="flex-shrink-0" />
              <div>
                <div className="small fw-medium">WhatsApp Owner</div>
                <div className="x-small text-muted-stone">{CONTACT_INFO.whatsappDisplay}</div>
              </div>
            </a>

            <a href={CONTACT_INFO.telUrl} className="concierge-popover-item">
              <Phone size={16} className="text-accent flex-shrink-0" />
              <div>
                <div className="small fw-medium">{CONTACT_INFO.phoneDisplay}</div>
                <div className="x-small text-muted-stone">Call front desk</div>
              </div>
            </a>

            <button type="button" onClick={() => go("/reserve")} className="concierge-popover-item">
              <Calendar size={16} className="text-accent flex-shrink-0" />
              <div>
                <div className="small fw-medium">Reserve Page</div>
                <div className="x-small text-muted-stone">Send booking to WhatsApp</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => go("/experiences?tab=safaris")}
              className="concierge-popover-item"
            >
              <Compass size={16} className="text-accent flex-shrink-0" />
              <div>
                <div className="small fw-medium">Corbett Safaris Page</div>
                <div className="x-small text-muted-stone">Zones &amp; permits</div>
              </div>
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="concierge-pill-btn"
        onClick={() => setOpen(!open)}
        aria-label="Toggle Concierge Menu"
        aria-expanded={open}
        aria-controls="concierge-quick-menu"
      >
        <Sparkles size={13} />
        <span>Concierge</span>
        <ChevronUp
          size={13}
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
          }}
        />
      </button>
    </aside>
  );
}
