import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, MessageCircle, ArrowRight, RotateCcw, ChevronDown, Phone, MapPin, Navigation } from "lucide-react";
import { askConcierge, isLiveAiEnabled, getOwnerWhatsappNumber, HOTEL_INFO } from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { trackEvent } from "../utils/analytics";
import { useCurrency } from "../context/CurrencyContext";
import { useRouter } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import { LOCAL_FAQS } from "../data/localFaqs";

const INITIAL_MESSAGE = {
  sender: "concierge",
  text: "Namaste from Mulberry Homestays. Tell me how many guests are traveling, your dates, or ask about Corbett safaris and dining.",
  time: "Now",
  actions: [],
};

export default function ConciergePage() {
  const { formatPrice } = useCurrency();
  const { navigate } = useRouter();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [engineSource, setEngineSource] = useState(isLiveAiEnabled() ? "gemini" : "concierge-engine");
  const [openFaq, setOpenFaq] = useState(0);
  const endRef = useRef(null);

  const quickPrompts = [
    "Suggest a room for 4 guests for 3 nights",
    "Which Corbett safari zones are open?",
    "How to reach from Delhi & airport",
    "Dining & in-house kitchen meals",
  ];

  const faqs = LOCAL_FAQS;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleAction = (act) => {
    if (act.type === "prefill_room") {
      navigate(`/reserve?suite=${act.roomId}`, {
        state: { room_type: act.roomId, guests: act.guests || 2 },
      });
    } else if (act.type === "scroll_tab") {
      navigate(`/experiences?tab=${act.tab || "safaris"}`);
    } else if (act.type === "scroll") {
      navigate("/reserve");
    }
  };

  const handleSend = async (textOverride) => {
    const text = textOverride || input;
    if (!text.trim() || loading) return;

    const userMsg = {
      sender: "user",
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const result = await askConcierge(nextHistory, { formatPrice });
      setEngineSource(result.source);
      setMessages((prev) => [
        ...prev,
        {
          sender: "concierge",
          text: result.reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          actions: result.actions || [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="AI Concierge & FAQs"
        title="Sanctuary"
        highlight="Assistant & Help."
        subtitle="Chat with our AI concierge for tailored room & safari guidance, or browse common arrival questions."
      />

      <section className="section-pad bg-linen">
        <div className="container">
          <div className="row g-5">
            {/* Left: Full Embedded AI Chatbot */}
            <div className="col-lg-7">
              <div className="soneva-card d-flex flex-column concierge-page-chat">
                <div className="d-flex justify-content-between align-items-center p-3 px-4 border-bottom bg-paper" style={{ borderColor: "var(--line)" }}>
                  <div>
                    <div className="small fw-semibold text-ink tracking-wide d-flex align-items-center gap-2">
                      <Sparkles size={14} className="text-accent" />
                      <span>MULBERRY AI CONCIERGE</span>
                    </div>
                    <div className="x-small text-muted-stone">
                      {engineSource === "gemini" ? "Live Gemini AI · Ramnagar" : "Smart Sanctuary Concierge · Ramnagar"}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-stone-outline py-1 px-2"
                    style={{ fontSize: "0.7rem" }}
                    onClick={() => setMessages([INITIAL_MESSAGE])}
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                </div>

                <div className="p-2 px-3 border-bottom d-flex gap-2 overflow-auto bg-paper" style={{ borderColor: "var(--line)" }}>
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="pill-tab py-1 px-3 text-nowrap"
                      style={{ fontSize: "0.72rem" }}
                      onClick={() => handleSend(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <div className="chat-messages">
                  {messages.map((m, i) => (
                    <div key={i} className={`chat-msg ${m.sender}`}>
                      <div style={{ whiteSpace: "pre-line" }}>{m.text.replace(/\*\*/g, "")}</div>
                      {m.actions && m.actions.length > 0 && (
                        <div className="d-flex flex-wrap gap-1 mt-2 pt-2 border-top" style={{ borderColor: "var(--line)" }}>
                          {m.actions.map((act, idx) =>
                            act.type === "whatsapp" ? (
                              <a
                                key={idx}
                                href={act.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-whatsapp-subtle py-1 px-2"
                                style={{ fontSize: "0.68rem" }}
                              >
                                <MessageCircle size={12} /> {act.label}
                              </a>
                            ) : (
                              <button
                                key={idx}
                                type="button"
                                className="btn-espresso py-1 px-2"
                                style={{ fontSize: "0.68rem" }}
                                onClick={() => handleAction(act)}
                              >
                                {act.label} <ArrowRight size={11} />
                              </button>
                            )
                          )}
                        </div>
                      )}
                      <div className="x-small opacity-75 mt-1">{m.time}</div>
                    </div>
                  ))}
                  {loading && <div className="chat-msg concierge text-muted-stone x-small">Thinking...</div>}
                  <div ref={endRef} />
                </div>

                <form
                  className="p-3 border-top d-flex gap-2 bg-paper"
                  style={{ borderColor: "var(--line)" }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                >
                  <label htmlFor="concierge-page-input" className="visually-hidden">
                    Ask Mulberry Concierge
                  </label>
                  <input
                    id="concierge-page-input"
                    type="text"
                    className="clean-input flex-grow-1"
                    placeholder="Ask about suites, guests, nights, safaris..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn-espresso px-3"
                    aria-label="Send message"
                    disabled={!input.trim() || loading}
                  >
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </div>

            {/* Right: Practical FAQs & Direct Owner Contact */}
            <div className="col-lg-5">
              <div className="mb-4 p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
                <span className="eyebrow-label">Direct Contact</span>
                <div className="d-flex flex-column gap-2 small text-secondary-stone mb-3">
                  <a
                    href={HOTEL_INFO.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="d-flex align-items-start gap-2 text-decoration-none text-secondary-stone"
                  >
                    <MapPin size={15} className="text-accent flex-shrink-0 mt-1" />
                    <span>{CONTACT_INFO.fullAddress}</span>
                  </a>
                  <a
                    href={CONTACT_INFO.telUrl}
                    className="d-flex align-items-center gap-2 text-decoration-none text-secondary-stone"
                  >
                    <Phone size={15} className="text-accent" />
                    <span>{CONTACT_INFO.phoneDisplay}</span>
                  </a>
                </div>
                <div className="d-flex flex-column gap-2">
                  <a
                    href={`https://wa.me/${getOwnerWhatsappNumber()}?text=${encodeURIComponent(`Hello ${CONTACT_INFO.businessName}, I have a question about staying at Mulberry Homestays.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp-subtle w-100"
                    onClick={() => trackEvent("whatsapp_click", { source_section: "concierge_page" })}
                  >
                    <MessageCircle size={14} /> Message Owner on WhatsApp ({CONTACT_INFO.whatsappDisplay})
                  </a>
                  <a
                    href={HOTEL_INFO.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-stone-outline w-100 justify-content-center"
                    onClick={() =>
                      trackEvent("directions_click", {
                        source_section: "concierge_page",
                        destination: "Mulberry Homestay",
                      })
                    }
                  >
                    <Navigation size={14} /> Get Directions on Google Maps
                  </a>
                </div>
              </div>

              <span className="eyebrow-label">Frequently Asked</span>
              <div className="border-top" style={{ borderColor: "var(--line)" }}>
                {faqs.map((faq, index) => {
                  const isOpen = openFaq === index;
                  return (
                    <div className="faq-row" key={index}>
                      <button
                        type="button"
                        className="faq-trigger"
                        style={{ fontSize: "1.12rem" }}
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          size={16}
                          className="flex-shrink-0 ms-2"
                          style={{
                            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                            transition: "transform 0.2s ease",
                          }}
                        />
                      </button>
                      {isOpen && <p className="x-small text-secondary-stone pb-3 mb-0">{faq.a}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
