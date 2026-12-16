import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  HOTEL_INFO,
  SERVICE_CATALOG,
  calculateServicesCost,
  createBooking,
  validateReservationInput,
  getSavedBookings,
  getIndiaTodayStr,
  resolveRoomImage,
  buildOwnerWhatsappUrl,
  buildCustomerWhatsappUrl,
  buildCustomerMailtoUrl,
  dispatchBookingPdf,
} from "../services/hotelService";
import { generateBookingPdf } from "../utils/bookingPdf";
import { useCurrency } from "../context/CurrencyContext";
import { trackEvent } from "../utils/analytics";
import BookingVoucherModal from "./BookingVoucherModal";
import TurnstileWidget from "./TurnstileWidget";
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Calendar,
  CreditCard,
  Printer,
  Users,
  FileDown,
  Mail,
  Share2,
  Loader2,
} from "lucide-react";

const getTodayStr = () => getIndiaTodayStr();
const addOneDay = (dateStr) => {
  const base = new Date(`${dateStr || getTodayStr()}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + 1);
  return base.toISOString().slice(0, 10);
};
const getTomorrowStr = () => addOneDay(getTodayStr());

function deriveInitialMode(prefill) {
  if (prefill?.bookingMode && ["room", "both", "services"].includes(prefill.bookingMode)) {
    return prefill.bookingMode;
  }
  if (Array.isArray(prefill?.selectedServices) && prefill.selectedServices.length > 0 && !prefill?.room_type) {
    return "services";
  }
  if (prefill?.room_type && !(Array.isArray(prefill?.selectedServices) && prefill.selectedServices.length > 0)) {
    return "room";
  }
  return "both";
}

export default function BookingForm({ rooms, services, prefillData, hideTitle = false }) {
  const activeServices = Array.isArray(services) && services.length ? services : SERVICE_CATALOG;
  const { formatPrice } = useCurrency();
  const [form, setForm] = useState(() => ({
    guest_name: "",
    email: "",
    phone: "",
    room_type: rooms?.[0]?.id ? String(rooms[0].id) : "",
    check_in: getTodayStr(),
    check_out: getTomorrowStr(),
    guests: 2,
    message: "",
    website: "",
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState(null);
  const [pdfArtifact, setPdfArtifact] = useState(null);
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [ownerWaUrl, setOwnerWaUrl] = useState("");
  const [savedBookings, setSavedBookings] = useState(() => getSavedBookings());
  const [voucherBooking, setVoucherBooking] = useState(null);
  const [turnstileToken, setTurnstileToken] = useState("");

  const [bookingMode, setBookingMode] = useState(() => deriveInitialMode(prefillData));
  const [paymentOption, setPaymentOption] = useState("hotel");
  const [selectedServices, setSelectedServices] = useState([]);
  const [safariRequested, setSafariRequested] = useState(false);
  const [transferRequested, setTransferRequested] = useState(false);

  const lastSubmittedRef = useRef("");
  const today = getTodayStr();
  const turnstileEnabled = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim());
  const isServicesOnly = bookingMode === "services";

  useEffect(() => {
    if (prefillData) {
      setBookingMode(deriveInitialMode(prefillData));
      setForm((prev) => ({
        ...prev,
        check_in: prefillData.check_in || prev.check_in,
        check_out: prefillData.check_out || prev.check_out,
        room_type: prefillData.room_type ? String(prefillData.room_type) : prev.room_type,
        guests: prefillData.guests ? Number(prefillData.guests) : prev.guests,
        message: prefillData.message ? prefillData.message : prev.message,
      }));
      if (prefillData.safariRequested) setSafariRequested(true);
      if (Array.isArray(prefillData.selectedServices) && prefillData.selectedServices.length > 0) {
        setSelectedServices((prev) => Array.from(new Set([...prev, ...prefillData.selectedServices])));
      }
    }
  }, [prefillData]);

  const handleModeChange = (nextMode) => {
    setBookingMode(nextMode);
    setError("");
    setFieldErrors({});
    if (nextMode === "room") {
      setSelectedServices([]);
    } else if (nextMode === "services") {
      // Auto-select first service if none checked yet so preview updates helpfully
      if (selectedServices.length === 0 && activeServices[0]) {
        setSelectedServices([activeServices[0].id]);
      }
    } else if (nextMode === "both" && !form.room_type && rooms[0]?.id) {
      setForm((p) => ({ ...p, room_type: String(rooms[0].id) }));
    }
  };

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleService = (id) => {
    setError("");
    setFieldErrors((prev) => {
      if (!prev.services) return prev;
      const next = { ...prev };
      delete next.services;
      return next;
    });
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const currentRoom = useMemo(
    () => rooms.find((r) => String(r.id) === String(form.room_type)) || rooms[0],
    [rooms, form.room_type]
  );

  const featuredService = useMemo(
    () =>
      activeServices.find((s) => selectedServices.includes(s.id)) ||
      activeServices[0],
    [activeServices, selectedServices]
  );

  const calculation = useMemo(() => {
    if (!form.check_in) return null;
    const effectiveCheckOut = isServicesOnly ? addOneDay(form.check_in) : form.check_out;
    if (!effectiveCheckOut) return null;
    const start = new Date(form.check_in);
    const end = new Date(effectiveCheckOut);
    const nights = isServicesOnly
      ? 1
      : Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
    if (isNaN(nights) || nights <= 0) return null;

    const nightly = isServicesOnly || !currentRoom ? 0 : Number(currentRoom.price_per_night) || 0;
    const roomTotal = isServicesOnly ? 0 : nightly * nights;
    const effectiveServiceIds = bookingMode === "room" ? [] : selectedServices;
    const { total: servicesTotal, labels: serviceLabels } = calculateServicesCost(
      effectiveServiceIds,
      Number(form.guests) || 1,
      activeServices
    );
    const total = roomTotal + servicesTotal;
    return { nights, nightly, roomTotal, servicesTotal, serviceLabels, total };
  }, [
    form.check_in,
    form.check_out,
    form.guests,
    currentRoom,
    selectedServices,
    activeServices,
    bookingMode,
    isServicesOnly,
  ]);

  async function handleSharePdfToCustomer() {
    if (!created || !pdfArtifact) return;
    if (navigator.canShare && navigator.canShare({ files: [pdfArtifact.file] })) {
      try {
        await navigator.share({
          title: `Mulberry Homestay Reservation ${created.reference}`,
          text: `Reservation PDF (${created.status}) for ${created.guest_name}`,
          files: [pdfArtifact.file],
        });
        return;
      } catch {
        // Fallback cleanly to customer WhatsApp URL
      }
    }
    window.open(
      buildCustomerWhatsappUrl(created, formatPrice(created.estimated_total)),
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function submit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");

    if (form.website.trim()) {
      return setError("Automated submission rejected.");
    }

    if (turnstileEnabled && !turnstileToken) {
      return setError("Please complete the human verification challenge before submitting.");
    }

    const activeServiceIdsForBooking = bookingMode === "room" ? [] : selectedServices;
    const { total: serviceCharges, labels: serviceLabels } = calculateServicesCost(
      activeServiceIdsForBooking,
      Number(form.guests) || 1,
      activeServices
    );

    const requestAddons = [];
    if (safariRequested) requestAddons.push("Jim Corbett Safari permit coordination");
    if (transferRequested) requestAddons.push("Pickup / Railway station transfer");
    if (paymentOption === "card_deposit") requestAddons.push("10% Priority Guarantee Hold Requested");

    const extras = [...serviceLabels, ...requestAddons];
    const cleanUserNotes = (form.message || "").trim();
    const combinedNotes = [
      cleanUserNotes,
      requestAddons.length ? `Requests: ${requestAddons.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const effectiveCheckOut = isServicesOnly ? addOneDay(form.check_in) : form.check_out;

    const candidatePayload = {
      booking_mode: bookingMode,
      guest_name: form.guest_name,
      email: form.email,
      phone: form.phone,
      room_type: isServicesOnly ? null : Number(form.room_type),
      check_in: form.check_in,
      check_out: effectiveCheckOut,
      guests: Number(form.guests),
      service_ids: activeServiceIdsForBooking,
      service_charges: serviceCharges,
      // Supabase create_booking RPC strictly enforces 'Pay on Arrival'
      payment_mode: "Pay on Arrival",
      extras,
      notes: combinedNotes.slice(0, 1000),
      message: [cleanUserNotes, `[${[...extras, "Pay on Arrival"].join("; ")}]`]
        .filter(Boolean)
        .join("\n")
        .slice(0, 1000),
    };

    const validationErrors = validateReservationInput(candidatePayload, rooms);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return setError(Object.values(validationErrors)[0]);
    }

    const signature = [
      bookingMode,
      form.guest_name.trim().toLowerCase(),
      form.email.trim().toLowerCase(),
      form.phone.replace(/\D/g, ""),
      isServicesOnly ? "services-only" : form.room_type,
      form.check_in,
      effectiveCheckOut,
      form.guests,
      extras.join(","),
    ].join("|");

    if (lastSubmittedRef.current === signature && created) {
      return setError(
        `Reservation ${created.reference} for these exact details was already submitted. Modify dates or room if creating a new booking.`
      );
    }

    setIsSubmitting(true);
    setCreated(null);
    setPdfArtifact(null);
    setDeliveryStatus(null);
    setOwnerWaUrl("");

    try {
      const result = await createBooking(candidatePayload, {
        rooms,
        services: activeServices,
      });
      const formattedTotal = formatPrice(result.estimated_total);
      const pdf = generateBookingPdf(result, formattedTotal);
      pdf.download();

      const waUrl = buildOwnerWhatsappUrl(result, formattedTotal);
      lastSubmittedRef.current = signature;
      setCreated(result);
      setPdfArtifact(pdf);
      setOwnerWaUrl(waUrl);
      setSavedBookings(getSavedBookings());
      setDeliveryStatus({ state: "sending" });

      // Privacy-safe analytics event (no guest PII)
      trackEvent("booking_submitted", {
        booking_mode: bookingMode,
        room_type_name: result.room_type_name,
        nights: Number(result.nights) || 1,
        guests: Number(result.guests) || 1,
        services_count: activeServiceIdsForBooking.length,
      });

      window.open(waUrl, "_blank", "noopener,noreferrer");

      const dispatchRes = await dispatchBookingPdf({
        booking: { ...result, honeypot: form.website },
        pdfBase64: pdf.base64,
        filename: pdf.filename,
        formattedTotal,
        turnstileToken,
        submissionKey: result.reference,
      });

      setDeliveryStatus({
        state: "done",
        emailSent: Boolean(dispatchRes?.email?.sent),
        emailNote: dispatchRes?.email?.note || "",
        whatsappSent: Boolean(dispatchRes?.whatsapp?.sent),
      });
    } catch (err) {
      setError(err.message || "Unable to complete your reservation.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const getGoogleCalendarUrl = (bookingData) => {
    if (!bookingData) return "#";
    const start = bookingData.check_in.replace(/-/g, "");
    const end = bookingData.check_out.replace(/-/g, "");
    const title = encodeURIComponent(`Stay at Mulberry Homestay (${bookingData.room_type_name})`);
    const details = encodeURIComponent(
      `Reference: ${bookingData.reference || `#${bookingData.id}`}\nStatus: ${bookingData.status || "Pending Confirmation"}\nGuest: ${bookingData.guest_name}\nRoom: ${bookingData.room_type_name}\nDirections: ${HOTEL_INFO.googleMapsUrl}`
    );
    const location = encodeURIComponent("Bailpokhra, Ramnagar, Uttarakhand 244715, India");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
  };

  return (
    <div>
      {!hideTitle && (
        <div className="mb-4">
          <span className="eyebrow-label">Direct Reservations</span>
          <h2 className="editorial-heading">
            Reserve Your Stay &amp; <em>Generate Booking PDF.</em>
          </h2>
        </div>
      )}

      <div className="reservation-card">
        <div className="row g-0">
          <div className="col-lg-4 reservation-preview-col p-4 p-md-5 d-flex flex-column justify-content-between">
            <div>
              <div className="x-small text-muted-stone text-uppercase tracking-wide mb-3">
                {isServicesOnly ? "Selected Services Package" : "Selected Room / Package"}
              </div>

              {isServicesOnly ? (
                <>
                  <div className="rounded overflow-hidden mb-3 border" style={{ borderColor: "var(--line)", aspectRatio: "16 / 10" }}>
                    <img
                      src={featuredService?.image || "/images/event-party-hall.webp"}
                      alt={featuredService?.name || "Homestay Services"}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                  <h4 className="font-serif fs-3 text-ink mb-1">Homestay Services Only</h4>
                  <div className="x-small text-muted-stone d-flex align-items-center gap-3 mb-4">
                    <span className="d-inline-flex align-items-center gap-1">
                      <Users size={13} className="text-accent" /> {form.guests}{" "}
                      {Number(form.guests) === 1 ? "Guest" : "Guests"}
                    </span>
                    <span>No Room Included</span>
                  </div>
                </>
              ) : (
                currentRoom && (
                  <>
                    <div className="rounded overflow-hidden mb-3 border" style={{ borderColor: "var(--line)", aspectRatio: "16 / 10" }}>
                      <img
                        src={resolveRoomImage(currentRoom)}
                        alt={currentRoom.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 60%" }}
                      />
                    </div>
                    <h4 className="font-serif fs-3 text-ink mb-1">{currentRoom.name}</h4>
                    <div className="x-small text-muted-stone d-flex align-items-center gap-3 mb-4">
                      <span className="d-inline-flex align-items-center gap-1">
                        <Users size={13} className="text-accent" /> Max {currentRoom.max_guests} Guests
                      </span>
                      <span>{currentRoom.size}</span>
                    </div>
                  </>
                )
              )}

              {calculation && (
                <div className="p-3 rounded border mb-4" style={{ background: "var(--bg-paper)", borderColor: "var(--line)" }}>
                  {!isServicesOnly && (
                    <div className="d-flex justify-content-between small text-secondary-stone mb-1">
                      <span>
                        {formatPrice(calculation.nightly)} × {calculation.nights}{" "}
                        {calculation.nights === 1 ? "night" : "nights"}
                      </span>
                      <span>{formatPrice(calculation.roomTotal)}</span>
                    </div>
                  )}
                  {(calculation.servicesTotal > 0 || isServicesOnly) && (
                    <div className="d-flex justify-content-between small text-secondary-stone mb-1">
                      <span>{isServicesOnly ? "Selected Services" : "Add-on Services"}</span>
                      <span>{formatPrice(calculation.servicesTotal)}</span>
                    </div>
                  )}
                  {isServicesOnly && calculation.serviceLabels.length > 0 && (
                    <div className="x-small text-muted-stone mt-1 mb-2">
                      {calculation.serviceLabels.join(" · ")}
                    </div>
                  )}
                  <div className="d-flex justify-content-between align-items-baseline pt-2 mt-2 border-top" style={{ borderColor: "var(--line)" }}>
                    <span className="x-small text-uppercase tracking-wide text-muted-stone">Estimated Total</span>
                    <strong className="font-serif fs-4 text-ink">{formatPrice(calculation.total)}</strong>
                  </div>
                  <div className="x-small text-muted-stone mt-1">
                    Inclusive of applicable taxes · Status:{" "}
                    <strong className="text-accent">Pending Confirmation</strong>
                  </div>
                </div>
              )}
            </div>

            {savedBookings.length > 0 && (
              <div className="pt-3 border-top" style={{ borderColor: "var(--line)" }}>
                <div className="x-small text-uppercase tracking-wide text-muted-stone mb-2">
                  Saved Device Folios
                </div>
                <div className="d-flex flex-column gap-2">
                  {savedBookings.slice(0, 3).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className="btn-stone-outline py-2 px-3 justify-content-between w-100"
                      style={{ fontSize: "0.72rem" }}
                      onClick={() => setVoucherBooking(b)}
                    >
                      <span>{b.reference || `#${b.id}`} · {b.room_type_name}</span>
                      <Printer size={13} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="col-lg-8 p-4 p-md-5">
            {/* Booking Option Tabs */}
            <div className="mb-4 pb-3 border-bottom" style={{ borderColor: "var(--line)" }}>
              <span id="booking-mode-label" className="clean-label mb-2">Choose Booking Option</span>
              <div className="d-flex flex-wrap gap-2" role="group" aria-labelledby="booking-mode-label">
                <button
                  type="button"
                  aria-pressed={bookingMode === "room"}
                  className={`pill-tab ${bookingMode === "room" ? "active" : ""}`}
                  onClick={() => handleModeChange("room")}
                >
                  Room Only
                </button>
                <button
                  type="button"
                  aria-pressed={bookingMode === "both"}
                  className={`pill-tab ${bookingMode === "both" ? "active" : ""}`}
                  onClick={() => handleModeChange("both")}
                >
                  Room + Services
                </button>
                <button
                  type="button"
                  aria-pressed={bookingMode === "services"}
                  className={`pill-tab ${bookingMode === "services" ? "active" : ""}`}
                  onClick={() => handleModeChange("services")}
                >
                  Services Only (No Room)
                </button>
              </div>
              <div className="x-small text-muted-stone mt-2">
                {bookingMode === "room" && "Book a private room, single bed, or Family BHK without extra facility charges."}
                {bookingMode === "both" && "Reserve your stay together with swimming pool access, party hall, birthday, or conference space."}
                {bookingMode === "services" && "Book Swimming Pool, Party Room, Kitty Party, Birthday Celebration, or Conference Room separately without a room."}
              </div>
            </div>

            <form onSubmit={submit} noValidate>
              <div className="visually-hidden" aria-hidden="true">
                <label htmlFor="website-trap">Website</label>
                <input
                  id="website-trap"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => update("website", e.target.value)}
                />
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="booking-guest-name" className="clean-label">Full Name *</label>
                  <input
                    id="booking-guest-name"
                    type="text"
                    required
                    aria-invalid={Boolean(fieldErrors.guest_name)}
                    aria-describedby={fieldErrors.guest_name ? "err-booking-guest-name" : undefined}
                    className={`clean-input ${fieldErrors.guest_name ? "border-danger" : ""}`}
                    placeholder="e.g. Vikram Singhania"
                    value={form.guest_name}
                    onChange={(e) => update("guest_name", e.target.value)}
                  />
                  {fieldErrors.guest_name && (
                    <div id="err-booking-guest-name" role="alert" className="x-small text-danger mt-1">{fieldErrors.guest_name}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="booking-phone" className="clean-label">Contact Number / WhatsApp *</label>
                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? "err-booking-phone" : undefined}
                    className={`clean-input ${fieldErrors.phone ? "border-danger" : ""}`}
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                  {fieldErrors.phone && (
                    <div id="err-booking-phone" role="alert" className="x-small text-danger mt-1">{fieldErrors.phone}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="booking-email" className="clean-label">Customer Email (For PDF Attachment) *</label>
                  <input
                    id="booking-email"
                    type="email"
                    required
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "err-booking-email" : undefined}
                    className={`clean-input ${fieldErrors.email ? "border-danger" : ""}`}
                    placeholder="guest@example.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                  {fieldErrors.email && (
                    <div id="err-booking-email" role="alert" className="x-small text-danger mt-1">{fieldErrors.email}</div>
                  )}
                </div>

                {!isServicesOnly && (
                  <div className="col-md-6">
                    <label htmlFor="booking-room-type" className="clean-label">Room / Family Package *</label>
                    <select
                      id="booking-room-type"
                      required
                      aria-invalid={Boolean(fieldErrors.room_type)}
                      aria-describedby={fieldErrors.room_type ? "err-booking-room-type" : undefined}
                      className={`clean-select ${fieldErrors.room_type ? "border-danger" : ""}`}
                      value={form.room_type}
                      onChange={(e) => update("room_type", e.target.value)}
                    >
                      <option value="">Choose room</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} · {formatPrice(r.price_per_night)}/n (Max {r.max_guests})
                        </option>
                      ))}
                    </select>
                    {fieldErrors.room_type && (
                      <div id="err-booking-room-type" role="alert" className="x-small text-danger mt-1">{fieldErrors.room_type}</div>
                    )}
                  </div>
                )}

                <div className={isServicesOnly ? "col-md-6" : "col-md-4"}>
                  <label htmlFor="booking-check-in" className="clean-label">
                    {isServicesOnly ? "Visit / Event Date *" : "Check-In *"}
                  </label>
                  <input
                    id="booking-check-in"
                    type="date"
                    required
                    min={today}
                    aria-invalid={Boolean(fieldErrors.check_in)}
                    aria-describedby={fieldErrors.check_in ? "err-booking-check-in" : undefined}
                    className={`clean-input ${fieldErrors.check_in ? "border-danger" : ""}`}
                    value={form.check_in}
                    onChange={(e) => update("check_in", e.target.value)}
                  />
                  {fieldErrors.check_in && (
                    <div id="err-booking-check-in" role="alert" className="x-small text-danger mt-1">{fieldErrors.check_in}</div>
                  )}
                </div>

                {!isServicesOnly && (
                  <div className="col-md-4">
                    <label htmlFor="booking-check-out" className="clean-label">Check-Out *</label>
                    <input
                      id="booking-check-out"
                      type="date"
                      required
                      min={form.check_in || today}
                      aria-invalid={Boolean(fieldErrors.check_out)}
                      aria-describedby={fieldErrors.check_out ? "err-booking-check-out" : undefined}
                      className={`clean-input ${fieldErrors.check_out ? "border-danger" : ""}`}
                      value={form.check_out}
                      onChange={(e) => update("check_out", e.target.value)}
                    />
                    {fieldErrors.check_out && (
                      <div id="err-booking-check-out" role="alert" className="x-small text-danger mt-1">{fieldErrors.check_out}</div>
                    )}
                  </div>
                )}

                <div className={isServicesOnly ? "col-md-6" : "col-md-4"}>
                  <label htmlFor="booking-guests" className="clean-label">
                    {isServicesOnly ? "Guests / Attendees" : "Guests"}
                  </label>
                  <select
                    id="booking-guests"
                    aria-invalid={Boolean(fieldErrors.guests)}
                    aria-describedby={fieldErrors.guests ? "err-booking-guests" : undefined}
                    className={`clean-select ${fieldErrors.guests ? "border-danger" : ""}`}
                    value={form.guests}
                    onChange={(e) => update("guests", e.target.value)}
                  >
                    {(isServicesOnly
                      ? [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]
                      : [1, 2, 3, 4, 5, 6]
                    ).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.guests && (
                    <div id="err-booking-guests" role="alert" className="x-small text-danger mt-1">{fieldErrors.guests}</div>
                  )}
                </div>

                <div className="col-12 mt-2">
                  <span id="booking-payment-label" className="clean-label">Payment Preference</span>
                  <div className="row g-2" role="radiogroup" aria-labelledby="booking-payment-label">
                    <div className="col-md-6">
                      <label htmlFor="booking-payment-hotel" className={`choice-box ${paymentOption === "hotel" ? "selected" : ""}`}>
                        <input
                          id="booking-payment-hotel"
                          type="radio"
                          name="paymentOption"
                          value="hotel"
                          checked={paymentOption === "hotel"}
                          onChange={() => setPaymentOption("hotel")}
                        />
                        <div>
                          <div className="small fw-medium text-ink">Pay on Arrival</div>
                          <div className="x-small text-muted-stone">No advance charge today.</div>
                        </div>
                      </label>
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="booking-payment-guarantee" className={`choice-box ${paymentOption === "card_deposit" ? "selected" : ""}`}>
                        <input
                          id="booking-payment-guarantee"
                          type="radio"
                          name="paymentOption"
                          value="card_deposit"
                          checked={paymentOption === "card_deposit"}
                          onChange={() => setPaymentOption("card_deposit")}
                        />
                        <div>
                          <div className="small fw-medium text-ink d-flex align-items-center gap-1">
                            <CreditCard size={13} className="text-accent" aria-hidden="true" /> 10% Priority Guarantee
                          </div>
                          <div className="x-small text-muted-stone">Hold request via owner confirmation.</div>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Official Services & Charges Selector */}
                <div className="col-12">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-1">
                    <span id="booking-services-label" className="clean-label mb-0">
                      {isServicesOnly
                        ? "Select Homestay Services to Book *"
                        : bookingMode === "room"
                        ? "Optional Stay Requests (Switch to Room + Services for Pool/Party/Hall)"
                        : "Optional Services & Facilities"}
                    </span>
                  </div>
                  <div className="row g-2" role="group" aria-labelledby="booking-services-label">
                    {bookingMode !== "room" &&
                      activeServices.map((svc) => {
                        const checked = selectedServices.includes(svc.id);
                        const isPerPerson = Boolean(svc.perPerson ?? svc.per_person);
                        const svcInputId = `booking-svc-${svc.id}`;
                        return (
                          <div key={svc.id} className="col-sm-6 col-md-4">
                            <label htmlFor={svcInputId} className={`choice-box ${checked ? "selected" : ""}`}>
                              <input
                                id={svcInputId}
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleService(svc.id)}
                              />
                              <div>
                                <div className="x-small fw-medium text-ink">{svc.name}</div>
                                <div className="x-small text-muted-stone">
                                  {formatPrice(svc.price)} {isPerPerson ? "/ person" : ""}
                                </div>
                              </div>
                            </label>
                          </div>
                        );
                      })}
                    <div className="col-sm-6 col-md-4">
                      <label htmlFor="booking-safari" className={`choice-box ${safariRequested ? "selected" : ""}`}>
                        <input
                          id="booking-safari"
                          type="checkbox"
                          checked={safariRequested}
                          onChange={(e) => setSafariRequested(e.target.checked)}
                        />
                        <div>
                          <div className="x-small fw-medium text-ink">Corbett Safari Desk</div>
                          <div className="x-small text-muted-stone">Permit Coordination</div>
                        </div>
                      </label>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <label htmlFor="booking-transfer" className={`choice-box ${transferRequested ? "selected" : ""}`}>
                        <input
                          id="booking-transfer"
                          type="checkbox"
                          checked={transferRequested}
                          onChange={(e) => setTransferRequested(e.target.checked)}
                        />
                        <div>
                          <div className="x-small fw-medium text-ink">Station Pickup</div>
                          <div className="x-small text-muted-stone">On Request</div>
                        </div>
                      </label>
                    </div>
                  </div>
                  {fieldErrors.services && (
                    <div role="alert" className="x-small text-danger mt-1">{fieldErrors.services}</div>
                  )}
                </div>

                <div className="col-12">
                  <label htmlFor="booking-notes" className="clean-label">Special Requests &amp; Meal Notes</label>
                  <textarea
                    id="booking-notes"
                    rows="2"
                    aria-invalid={Boolean(fieldErrors.notes)}
                    className={`clean-textarea ${fieldErrors.notes ? "border-danger" : ""}`}
                    placeholder="Self-kitchen setup, weekly meal preferences, pre-safari breakfast..."
                    value={form.message}
                    onChange={(e) => update("message", e.target.value)}
                  ></textarea>
                </div>

                {turnstileEnabled && (
                  <div className="col-12">
                    <TurnstileWidget onVerify={setTurnstileToken} />
                  </div>
                )}
              </div>

              {error && (
                <div className="mt-3 p-3 rounded d-flex align-items-center gap-2 small bg-danger-subtle text-danger border border-danger-subtle" role="alert">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {created && (
                <div className="mt-4 p-4 rounded border" style={{ background: "var(--accent-soft)", borderColor: "var(--accent)" }} role="status">
                  <div className="d-flex align-items-start gap-3">
                    <CheckCircle2 size={20} className="text-accent flex-shrink-0 mt-1" />
                    <div className="w-100">
                      <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-1">
                        <h5 className="font-serif text-ink mb-0">
                          Reservation {created.reference || `#${created.id}`} Created
                        </h5>
                        <span className="x-small fw-semibold text-uppercase tracking-wide text-accent">
                          {created.status}
                        </span>
                      </div>

                      <p className="x-small text-secondary-stone mb-2">
                        Your branded reservation PDF (<strong>{pdfArtifact?.filename}</strong>) has been generated for{" "}
                        <strong>{created.room_type_name}</strong> (
                        {!created.room_type_id && !created.room_type
                          ? `${created.check_in} · Services Only`
                          : `${created.nights} ${created.nights === 1 ? "night" : "nights"}`}
                        ).
                      </p>

                      {deliveryStatus?.state === "sending" && (
                        <p className="x-small text-accent d-flex align-items-center gap-2 mb-3">
                          <Loader2 size={13} className="spin" /> Delivering reservation PDF to {created.email}...
                        </p>
                      )}

                      {deliveryStatus?.state === "done" && (
                        <p className="x-small text-secondary-stone mb-3">
                          {deliveryStatus.emailSent
                            ? deliveryStatus.emailNote || `Reservation PDF emailed to ${created.email}. `
                            : `Automated email delivery is not configured yet—use "Download Reservation PDF" or "Customer Email" below. `}
                          {deliveryStatus.whatsappSent
                            ? `WhatsApp PDF sent to ${created.phone}.`
                            : `WhatsApp summary opened for the owner desk.`}
                        </p>
                      )}

                      <div className="d-flex flex-wrap gap-2">
                        {pdfArtifact && (
                          <button
                            type="button"
                            className="btn-espresso py-2 px-3"
                            onClick={() => pdfArtifact.download()}
                          >
                            <FileDown size={13} /> Download Reservation PDF
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-stone-outline py-2 px-3"
                          onClick={handleSharePdfToCustomer}
                        >
                          <Share2 size={13} /> Share PDF / Customer WhatsApp
                        </button>
                        <a
                          href={buildCustomerMailtoUrl(created, formatPrice(created.estimated_total))}
                          className="btn-stone-outline py-2 px-3"
                        >
                          <Mail size={13} /> Customer Email
                        </a>
                        <a
                          href={ownerWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-whatsapp-subtle"
                          onClick={() =>
                            trackEvent("whatsapp_click", {
                              source_section: "booking_confirmation",
                              booking_mode: bookingMode,
                            })
                          }
                        >
                          <MessageSquare size={14} /> Owner WhatsApp
                        </a>
                        <button
                          type="button"
                          className="btn-stone-outline py-2 px-3"
                          onClick={() => setVoucherBooking(created)}
                        >
                          <Printer size={13} /> Print Voucher
                        </button>
                        <a
                          href={getGoogleCalendarUrl(created)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-stone-outline py-2 px-3"
                        >
                          <Calendar size={13} /> Calendar
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <button type="submit" className="btn-espresso w-100 py-3" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="spin" /> Generating PDF &amp; Submitting...
                    </>
                  ) : (
                    <>
                      Confirm Reservation, Download PDF &amp; Send <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </div>

              <div className="d-flex flex-wrap justify-content-center gap-4 mt-3 x-small text-muted-stone">
                <span className="d-inline-flex align-items-center gap-1">
                  <FileDown size={13} className="text-accent" /> Branded A4 PDF
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <Mail size={13} className="text-accent" /> Email &amp; WhatsApp Ready
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <ShieldCheck size={13} className="text-accent" /> Pending Confirmation Hold
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>

      {voucherBooking && (
        <BookingVoucherModal booking={voucherBooking} onClose={() => setVoucherBooking(null)} />
      )}
    </div>
  );
}
