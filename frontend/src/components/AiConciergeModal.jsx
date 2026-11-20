import React, { useState, useRef, useEffect } from "react";
import { X, Send, Bot, User, Sparkles, MessageCircle, Phone, Compass, MapPin } from "lucide-react";
import { askConcierge } from "../services/api";

export default function AiConciergeModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [messages, setMessages] = useState([
    {
      sender: "concierge",
      text: "Namaste and warm greetings from Mulberry Hotel & Private Reserve. I am your personal digital concierge. How may I assist your Ramnagar stay today?",
      time: "Just now",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = [
    "Corbett Tiger Safari zones & timings",
    "How to reach from Delhi & airport routes",
    "Dining venues & private chef barbecue",
    "Soma Spa & heated infinity pool",
    "Check-in timings & early arrival",
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (userText) => {
    const textToSend = userText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg = {
      sender: "user",
      text: textToSend.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const result = await askConcierge(textToSend);
      setMessages((prev) => [
        ...prev,
        {
          sender: "concierge",
          text: result.reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "concierge",
          text: "I am delighted to assist. You can also reach our 24/7 Front Desk directly at +91 95488 14363 or on WhatsApp.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="luxury-modal-backdrop" onClick={onClose}>
      <div
        className="luxury-ai-chat-card shadow-luxury"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        {/* Chat Header */}
        <div className="chat-header d-flex justify-content-between align-items-center p-3 bg-noir border-bottom border-secondary border-opacity-25">
          <div className="d-flex align-items-center gap-2">
            <div className="brand-crest" style={{ width: "36px", height: "36px" }}>
              <span className="crest-letter" style={{ fontSize: "1.2rem" }}>M</span>
            </div>
            <div>
              <strong className="d-block text-white font-serif">MULBERRY SANCTUARY CONCIERGE</strong>
              <span className="x-small gold-text d-flex align-items-center gap-1">
                <span className="online-indicator"></span> 24/7 Digital Assistant · Ramnagar
              </span>
            </div>
          </div>
          <button className="luxury-modal-close position-static" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="quick-chips-bar p-2 bg-noir-card border-bottom border-secondary border-opacity-25 d-flex gap-2 overflow-auto">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              className="quick-chip-btn text-nowrap"
              onClick={() => handleSend(q)}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat Messages Body */}
        <div className="chat-body p-3">
          {messages.map((m, i) => (
            <div key={i} className={`chat-message-row ${m.sender === "user" ? "user-row" : "concierge-row"}`}>
              <div className="message-bubble">
                <div className="message-sender-name">
                  {m.sender === "user" ? "You" : "Mulberry Concierge"}
                </div>
                <div className="message-text">{m.text}</div>
                <span className="message-timestamp">{m.time}</span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-message-row concierge-row">
              <div className="message-bubble typing-bubble">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <form
          className="chat-input-bar p-3 bg-noir-elevated border-top border-secondary border-opacity-25 d-flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="luxury-input flex-grow-1"
            placeholder="Inquire about safaris, dining, airport transfers..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn btn-luxury-gold" disabled={!input.trim() || loading}>
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
