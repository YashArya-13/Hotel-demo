import React, { useState } from "react";
import { ChevronDown, MapPin, MessageCircle, ArrowRight } from "lucide-react";
import { LOCAL_FAQS } from "../data/localFaqs";
import { CONTACT_INFO, getOfficialWhatsappDigits } from "../config/contactConfig";
import { Link } from "../context/RouterContext";
import { trackEvent } from "../utils/analytics";

export default function LocalFaqSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="py-5 mb-5 border-bottom" style={{ borderColor: "var(--line)" }} id="local-faqs">
      <div className="row g-4 align-items-start">
        <div className="col-lg-5">
          <span className="eyebrow-label">Local Stay &amp; Booking FAQs</span>
          <h2 className="editorial-heading mb-3">
            Bailpokhra &amp; Corbett <em>Questions Answered.</em>
          </h2>
          <p className="small text-secondary-stone mb-4">
            Verified practical details for stays at{" "}
            <strong className="text-ink">Mulberry Homestay, Corbett</strong> on{" "}
            {CONTACT_INFO.fullAddress}.
          </p>
          <div className="d-flex flex-wrap gap-2">
            <a
              href={CONTACT_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-stone-outline"
              onClick={() =>
                trackEvent("directions_click", {
                  source_section: "home_faq_directions",
                  destination: CONTACT_INFO.businessName,
                })
              }
            >
              <MapPin size={14} aria-hidden="true" /> Directions on Google Maps
            </a>
            <a
              href={`https://wa.me/${getOfficialWhatsappDigits()}?text=${encodeURIComponent(
                `Hello ${CONTACT_INFO.businessName}, I have a question about rooms, swimming pool, or events in Bailpokhra.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp-subtle"
              onClick={() => trackEvent("whatsapp_click", { source_section: "home_faq_whatsapp" })}
            >
              <MessageCircle size={14} aria-hidden="true" /> Ask on WhatsApp
            </a>
            <Link to="/concierge" className="btn-stone-outline">
              All FAQs &amp; AI Help <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="d-flex flex-column gap-2">
            {LOCAL_FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded border bg-paper"
                  style={{ borderColor: "var(--line)" }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="w-100 bg-transparent border-0 p-3 px-4 text-start d-flex justify-content-between align-items-center gap-3"
                  >
                    <h3 className="font-serif fs-6 text-ink mb-0">{item.q}</h3>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className="text-muted-stone flex-shrink-0"
                      style={{
                        transform: isOpen ? "rotate(180deg)" : "none",
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3 small text-secondary-stone" style={{ lineHeight: 1.65 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
