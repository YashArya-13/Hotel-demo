import React, { useState, useRef, useEffect } from "react";
import { X, Send, Sparkles, MessageCircle, ArrowRight, RotateCcw } from "lucide-react";
import { askConcierge, isLiveAiEnabled } from "../services/hotelService";
import { useCurrency } from "../context/CurrencyContext";
import { useRouter } from "../context/RouterContext";

const INITIAL_MESSAGE = {
  sender: "concierge",
  text: "Namaste from Mulberry Hotel & Private Reserve. Tell me how many guests are traveling, your dates, or ask about Corbett safaris and dining.",
  time: "Now",
  actions: [],
};

export default function AiConciergeModal({ isOpen, onClose }) {
  const { formatPrice } = useCurrency();
  const { navigate } = useRouter();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [engineSource, setEngineSource] = useState(isLiveAiEnabled() ? "gemini" : "concierge-engine");
  const messagesEndRef = useRef(null);

  const quickPrompts = [
    "Suggest a room for 4 guests for 3 nights",
    "Which Corbett safari zones are open?",
    "How to reach from Delhi & airport",
    "Dining & in-house kitchen meals",
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleActionClick = (action) => {
    onClose();
    if (action.type === "prefill_room") {
      navigate(`/reserve?suite=${action.roomId}`, {
        state: {
          room_type: action.roomId,
          guests: action.guests || 2,
        },
      });
    } else if (action.type === "scroll_tab") {
      navigate(`/experiences?tab=${action.tab || "safaris"}`);
    } else if (action.type === "scroll") {
      navigate("/reserve");
    }
  };

  const handleSend = async (userText) => {
    const textToSend = userText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg = {
      sender: "user",
      text: textToSend.trim(),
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
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="chat-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-concierge-title"
      >
        <div className="d-flex justify-content-between align-items-center p-3 px-4 border-bottom bg-paper" style={{ borderColor: "var(--line)" }}>
          <div>
            <h2 id="ai-concierge-title" className="small fw-semibold text-ink tracking-wide d-flex align-items-center gap-2 mb-0">
              <Sparkles size={14} className="text-accent" aria-hidden="true" />
              <span>MULBERRY AI CONCIERGE</span>
            </h2>
            <div className="x-small text-muted-stone">
              {engineSource === "gemini" ? "Live Gemini AI · Ramnagar" : "Smart Sanctuary Concierge · Ramnagar"}
            </div>
          </div>
          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              className="btn btn-sm text-muted-stone p-1"
              onClick={() => setMessages([INITIAL_MESSAGE])}
              title="Reset conversation"
              aria-label="Reset conversation"
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              className="modal-close-btn position-static"
              onClick={onClose}
              aria-label="Close concierge"
            >
              <X size={16} />
            </button>
          </div>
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
                        onClick={() => handleActionClick(act)}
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
          {loading && (
            <div className="chat-msg concierge text-muted-stone x-small">
              Thinking...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form
          className="p-3 border-top d-flex gap-2 bg-paper"
          style={{ borderColor: "var(--line)" }}
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <label htmlFor="ai-modal-input" className="visually-hidden">
            Ask Mulberry AI Concierge
          </label>
          <input
            id="ai-modal-input"
            type="text"
            className="clean-input flex-grow-1"
            placeholder="Ask about suites, guests, nights, safaris..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoFocus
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
  );
}
