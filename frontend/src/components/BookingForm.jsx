import React, { useState, useMemo, useEffect } from "react";
import { createBooking } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";
import BookingVoucherModal from "./BookingVoucherModal";
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  Calendar,
  Users,
  CreditCard,
  Printer,
  Mail,
  Lock,
} from "lucide-react";

const initialForm = {
  guest_name: "",
  email: "",
  phone: "",
  room_type: "",
  check_in: "",
  check_out: "",
  guests: 2,
  message: "",
};

const getTodayStr = () => new Date().toISOString().slice(0, 10);
const getTomorrowStr = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function BookingForm({ rooms, prefillData }) {
  const { formatPrice } = useCurrency();
  const [form, setForm] = useState(() => ({
    ...initialForm,
    check_in: getTodayStr(),
    check_out: getTomorrowStr(),
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [showVoucher, setShowVoucher] = useState(false);

  // Guarantee options
  const [paymentOption, setPaymentOption] = useState("hotel"); // "hotel" | "card_deposit"

  // Concierge add-ons
  const [safariRequested, setSafariRequested] = useState(false);
  const [transferRequested, setTransferRequested] = useState(false);
  const [celebrationRequested, setCelebrationRequested] = useState(false);

  const today = getTodayStr();

  // Sync prefillData when passed from Hero quick bar, package card, or modal
  useEffect(() => {
    if (prefillData) {
      setForm((prev) => ({
        ...prev,
        check_in: prefillData.check_in || prev.check_in,
        check_out: prefillData.check_out || prev.check_out,
        room_type: prefillData.room_type ? String(prefillData.room_type) : prev.room_type,
        guests: prefillData.guests ? Number(prefillData.guests) : prev.guests,
        message: prefillData.message ? prefillData.message : prev.message,
      }));
      if (prefillData.safariRequested) setSafariRequested(true);
    }
  }, [prefillData]);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
  };

  // Find currently selected room object
  const currentRoom = useMemo(() => {
    return rooms.find((r) => String(r.id) === String(form.room_type));
  }, [rooms, form.room_type]);

  // Calculate nights and estimated total
  const calculation = useMemo(() => {
    if (!form.check_in || !form.check_out || !currentRoom) return null;
    const start = new Date(form.check_in);
    const end = new Date(form.check_out);
    const diffTime = end.getTime() - start.getTime();
    const nights = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)));
    if (isNaN(nights) || nights <= 0) return null;
    const nightly = Number(currentRoom.price_per_night) || 0;
    const total = nightly * nights;
    const deposit = Math.round(total * 0.1);
    return { nights, nightly, total, deposit };
  }, [form.check_in, form.check_out, currentRoom]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setCreated(null);

    if (!form.room_type) {
      return setError("Please select a sanctuary suite or villa.");
    }

    setBusy(true);

    // Build comprehensive concierge notes
    let notes = form.message || "";
    const extras = [];
    if (safariRequested) extras.push("Jim Corbett Tiger Safari permit coordination");
    if (transferRequested) extras.push("Private airport / helipad chauffeur transfer");
    if (celebrationRequested) extras.push("Special celebration / anniversary arrangement");
    if (paymentOption === "card_deposit") extras.push("Guarantee Mode: 10% Instant Token Deposit Requested");
    else extras.push("Guarantee Mode: Pay at Hotel upon Arrival");

    if (extras.length > 0) {
      notes += `\n[VIP Concierge Add-ons: ${extras.join("; ")}]`;
    }

    try {
      const payload = {
        guest_name: form.guest_name,
        email: form.email,
        phone: form.phone,
        room_type: Number(form.room_type),
        check_in: form.check_in,
        check_out: form.check_out,
        guests: Number(form.guests),
        message: notes.trim(),
      };

      const result = await createBooking(payload);
      setCreated(result);

      // WhatsApp luxury concierge text
      const number = (import.meta.env.VITE_HOTEL_WHATSAPP || "919548814363").replace(/\D/g, "");
      const whatsappMsg = [
        `*NEW VIP RESERVATION ENQUIRY · MULBERRY HOTEL*`,
        `Reservation ID: #${result.id}`,
        `Guest Name: ${form.guest_name}`,
        `Sanctuary: ${result.room_type_name}`,
        `Check-in: ${form.check_in}`,
        `Check-out: ${form.check_out}`,
        `Guests: ${form.guests} Guests`,
        `Contact Phone: ${form.phone}`,
        `Guarantee Mode: ${paymentOption === "card_deposit" ? "Instant Card Deposit" : "Pay at Hotel"}`,
        extras.length > 0 ? `Requested Privileges: ${extras.join(", ")}` : null,
        `Please confirm availability, VIP arrival arrangements, and final folio.`,
      ].filter(Boolean).join("\n");

      if (number && !number.includes("XXXXXXXX")) {
        // Option to open WhatsApp in background
        const url = `https://wa.me/${number}?text=${encodeURIComponent(whatsappMsg)}`;
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setError(err.message || "An error occurred while submitting your enquiry.");
    } finally {
      setBusy(false);
    }
  }

  // Google calendar generator
  const getGoogleCalendarUrl = (bookingData) => {
    if (!bookingData) return "#";
    const start = bookingData.check_in.replace(/-/g, "");
    const end = bookingData.check_out.replace(/-/g, "");
    const title = encodeURIComponent(`Stay at Mulberry Hotel & Reserve (${bookingData.room_type_name})`);
    const details = encodeURIComponent(`Reservation #${bookingData.id}\nGuest: ${bookingData.guest_name}\nRoom: ${bookingData.room_type_name}\nConcierge: +91 95488 14363`);
    const location = encodeURIComponent("Bailpokhra, Ramnagar, Nainital District, Uttarakhand, 244715, India");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
  };

  return (
    <div className="luxury-reservation-card shadow-luxury" id="reservation">
      <div className="reservation-header text-center mb-4">
        <div className="section-label-luxury justify-content-center">
          <span className="label-line"></span>
          VIP CONCIERGE DESK & RESERVATIONS
          <span className="label-line"></span>
        </div>
        <h2 className="section-headline-serif text-white">
          Begin Your Escape.<br />
          <em>Multi-Channel Reservation.</em>
        </h2>
        <p className="text-muted-luxury small max-w-600 mx-auto mt-2">
          Reserve your sanctuary suite with immediate email confirmation, digital stay voucher, and zero advance payment required.
        </p>
      </div>

      <form onSubmit={submit} className="luxury-form">
        <div className="row g-3">
          {/* Guest Name */}
          <div className="col-md-6">
            <label className="luxury-label">
              FULL NAME <span className="gold-text">*</span>
            </label>
            <input
              type="text"
              required
              className="luxury-input"
              placeholder="e.g. Maharani Gayatri / Mr. Vikram Singhania"
              value={form.guest_name}
              onChange={(e) => update("guest_name", e.target.value)}
            />
          </div>

          {/* Phone */}
          <div className="col-md-6">
            <label className="luxury-label">
              CONTACT NUMBER <span className="gold-text">*</span>
            </label>
            <input
              type="tel"
              required
              className="luxury-input"
              placeholder="+91 98765 43210"
              pattern="[+0-9() -]{8,20}"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
            />
          </div>

          {/* Email */}
          <div className="col-md-6">
            <label className="luxury-label">
              EMAIL ADDRESS (FOR INSTANT CONFIRMATION & VOUCHER) <span className="gold-text">*</span>
            </label>
            <input
              type="email"
              required
              className="luxury-input"
              placeholder="guest@luxury.com"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </div>

          {/* Suite Selection */}
          <div className="col-md-6">
            <label className="luxury-label">
              SELECT SUITE / VILLA <span className="gold-text">*</span>
            </label>
            <select
              required
              className="luxury-select"
              value={form.room_type}
              onChange={(e) => update("room_type", e.target.value)}
            >
              <option value="">Choose your sanctuary</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {formatPrice(r.price_per_night)}/night (Max {r.max_guests} guests)
                </option>
              ))}
            </select>
          </div>

          {/* Check-In */}
          <div className="col-md-4">
            <label className="luxury-label">
              CHECK-IN DATE <span className="gold-text">*</span>
            </label>
            <input
              type="date"
              required
              min={today}
              className="luxury-input"
              value={form.check_in}
              onChange={(e) => update("check_in", e.target.value)}
            />
          </div>

          {/* Check-Out */}
          <div className="col-md-4">
            <label className="luxury-label">
              CHECK-OUT DATE <span className="gold-text">*</span>
            </label>
            <input
              type="date"
              required
              min={form.check_in || today}
              className="luxury-input"
              value={form.check_out}
              onChange={(e) => update("check_out", e.target.value)}
            />
          </div>

          {/* Guests */}
          <div className="col-md-4">
            <label className="luxury-label">NUMBER OF GUESTS</label>
            <select
              className="luxury-select"
              value={form.guests}
              onChange={(e) => update("guests", e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </div>

          {/* Payment & Guarantee Option */}
          <div className="col-12 mt-3">
            <label className="luxury-label mb-2">RESERVATION GUARANTEE METHOD</label>
            <div className="row g-2">
              <div className="col-md-6">
                <label className={`guarantee-card-option ${paymentOption === "hotel" ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="paymentOption"
                    value="hotel"
                    checked={paymentOption === "hotel"}
                    onChange={() => setPaymentOption("hotel")}
                  />
                  <div>
                    <strong className="d-block text-white font-serif">Reserve Now · Pay on Arrival</strong>
                    <span className="x-small text-muted-luxury">Zero deposit required today. Settle via Card/Cash/UPI upon check-in.</span>
                  </div>
                </label>
              </div>

              <div className="col-md-6">
                <label className={`guarantee-card-option ${paymentOption === "card_deposit" ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="paymentOption"
                    value="card_deposit"
                    checked={paymentOption === "card_deposit"}
                    onChange={() => setPaymentOption("card_deposit")}
                  />
                  <div>
                    <strong className="d-block text-white font-serif d-flex align-items-center gap-1">
                      <CreditCard size={14} className="gold-text" /> Instant Guarantee Token (10%)
                    </strong>
                    <span className="x-small text-muted-luxury">Priority VIP room lock with instant digital payment authorization receipt.</span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* VIP Concierge Add-ons */}
          <div className="col-12 mt-3">
            <label className="luxury-label mb-2">COMPLIMENTARY CONCIERGE ASSISTANCE (OPTIONAL)</label>
            <div className="row g-2">
              <div className="col-md-4">
                <label className="concierge-checkbox-wrap">
                  <input
                    type="checkbox"
                    checked={safariRequested}
                    onChange={(e) => setSafariRequested(e.target.checked)}
                  />
                  <span>Jim Corbett Tiger Safari</span>
                </label>
              </div>
              <div className="col-md-4">
                <label className="concierge-checkbox-wrap">
                  <input
                    type="checkbox"
                    checked={transferRequested}
                    onChange={(e) => setTransferRequested(e.target.checked)}
                  />
                  <span>Airport / Helipad Chauffeur</span>
                </label>
              </div>
              <div className="col-md-4">
                <label className="concierge-checkbox-wrap">
                  <input
                    type="checkbox"
                    checked={celebrationRequested}
                    onChange={(e) => setCelebrationRequested(e.target.checked)}
                  />
                  <span>Anniversary / Celebration Décor</span>
                </label>
              </div>
            </div>
          </div>

          {/* Special Requests */}
          <div className="col-12">
            <label className="luxury-label">BESPOKE PREFERENCES & DIETARY REQUESTS</label>
            <textarea
              rows="3"
              className="luxury-textarea"
              placeholder="e.g. Quiet ground-floor suite, gluten-free dining preferences, arrival by helicopter..."
              value={form.message}
              onChange={(e) => update("message", e.target.value)}
            ></textarea>
          </div>
        </div>

        {/* Live Stay Folio Estimator */}
        {calculation && (
          <div className="live-folio-estimator mt-4">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-muted-luxury small">
                {currentRoom.name} · {calculation.nights} {calculation.nights === 1 ? "Night" : "Nights"}
              </span>
              <span className="gold-text font-serif fs-5">
                Est. Total: {formatPrice(calculation.total)}*
              </span>
            </div>
            {paymentOption === "card_deposit" && (
              <div className="gold-text small mt-1">
                Deposit Due Today (10%): {formatPrice(calculation.deposit)} · Balance Payable on Arrival
              </div>
            )}
            <div className="text-muted-luxury x-small mt-1">
              *Taxes and government fees applicable at checkout. Zero cancellation fee up to 7 days prior.
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="alert luxury-alert-danger mt-3 d-flex align-items-center gap-2" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert with Multi-Channel Integrations */}
        {created && (
          <div className="alert luxury-alert-success mt-4" role="alert">
            <div className="d-flex align-items-start gap-3">
              <CheckCircle2 size={24} className="gold-text flex-shrink-0 mt-1" />
              <div className="w-100">
                <h5 className="font-serif text-white mb-1">
                  Enquiry #{created.id} Confirmed With Pleasure!
                </h5>
                <p className="small mb-3 text-muted-luxury">
                  Your reservation request for <strong>{created.room_type_name}</strong> is recorded. An official confirmation email has been dispatched to <strong>{created.email}</strong> and hotel management has been alerted.
                </p>

                {/* Multi-Channel Action Buttons */}
                <div className="d-flex flex-wrap gap-2 pt-2 border-top border-secondary border-opacity-25">
                  {/* Digital Voucher */}
                  <button
                    type="button"
                    className="btn btn-luxury-gold btn-sm d-inline-flex align-items-center gap-1"
                    onClick={() => setShowVoucher(true)}
                  >
                    <Printer size={14} /> View & Print Stay Voucher
                  </button>

                  {/* Add to Google Calendar */}
                  <a
                    href={getGoogleCalendarUrl(created)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-luxury-outline-light btn-sm d-inline-flex align-items-center gap-1"
                  >
                    <Calendar size={14} /> Add to Calendar
                  </a>

                  {/* WhatsApp VIP Concierge */}
                  <a
                    href={`https://wa.me/${(import.meta.env.VITE_HOTEL_WHATSAPP || "919548814363").replace(/\D/g, "")}?text=${encodeURIComponent(`Hello Mulberry Hotel Concierge, I submitted Enquiry #${created.id} for ${created.room_type_name}. Please confirm availability.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-whatsapp btn-sm d-inline-flex align-items-center gap-1"
                  >
                    <MessageSquare size={14} /> WhatsApp Concierge
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-4 pt-2">
          <button
            type="submit"
            className="btn btn-luxury-gold btn-lg w-100 py-3"
            disabled={busy || rooms.length === 0}
          >
            {busy ? "Confirming Folio..." : "Confirm VIP Sanctuary Reservation"}
            <ArrowRight size={18} className="ms-2" />
          </button>
        </div>

        <div className="d-flex justify-content-center align-items-center gap-4 mt-3 text-muted-luxury small">
          <span className="d-flex align-items-center gap-1">
            <Mail size={14} className="gold-text" /> Instant Email Confirmation
          </span>
          <span>·</span>
          <span className="d-flex align-items-center gap-1">
            <Printer size={14} className="gold-text" /> Printable Voucher
          </span>
          <span>·</span>
          <span className="d-flex align-items-center gap-1">
            <Calendar size={14} className="gold-text" /> Calendar Integration
          </span>
        </div>
      </form>

      {/* Voucher Modal */}
      {showVoucher && created && (
        <BookingVoucherModal booking={created} onClose={() => setShowVoucher(false)} />
      )}
    </div>
  );
}
