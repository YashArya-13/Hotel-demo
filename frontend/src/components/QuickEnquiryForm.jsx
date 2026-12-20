import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Mail,
  Phone,
  BedDouble,
  Clock,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import {
  getIndiaTodayStr,
  submitBookingEnquiry,
  getOwnerWhatsappNumber,
} from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { trackEvent } from "../utils/analytics";
import { Link } from "../context/RouterContext";

export const ENQUIRY_TYPE_OPTIONS = [
  "Room/Family Stay",
  "Swimming Pool",
  "Birthday Celebration",
  "Kitty Party",
  "Party Hall",
  "Conference Hall",
  "Other",
];

const SERVICE_ID_TO_ENQUIRY_TYPE = {
  swimming_pool: "Swimming Pool",
  birthday: "Birthday Celebration",
  kitty_party: "Kitty Party",
  party_room: "Party Hall",
  conference: "Conference Hall",
};

function addDaysIso(isoDate, days) {
  const base = new Date(`${isoDate}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

function resolveInitialEnquirySelection(prefillData = {}) {
  const explicit = prefillData.enquiry_type;
  if (explicit && ENQUIRY_TYPE_OPTIONS.includes(explicit)) {
    return explicit;
  }

  const servicesList = Array.isArray(prefillData.selectedServices)
    ? prefillData.selectedServices
    : [];
  const firstSvc = servicesList[0];

  if (prefillData.bookingMode === "services") {
    return SERVICE_ID_TO_ENQUIRY_TYPE[firstSvc] || "Swimming Pool";
  }

  if (firstSvc && SERVICE_ID_TO_ENQUIRY_TYPE[firstSvc] && !prefillData.room_type && prefillData.bookingMode !== "both") {
    return SERVICE_ID_TO_ENQUIRY_TYPE[firstSvc];
  }

  if (prefillData.serviceQuery && SERVICE_ID_TO_ENQUIRY_TYPE[prefillData.serviceQuery]) {
    return SERVICE_ID_TO_ENQUIRY_TYPE[prefillData.serviceQuery];
  }

  return "Room/Family Stay";
}

function resolveInitialNotes(prefillData = {}) {
  const notes = [];
  if (prefillData.safariRequested) {
    notes.push("Interested in Jim Corbett safari guidance along with stay.");
  }
  if (prefillData.message) {
    notes.push(String(prefillData.message).trim());
  }
  if (
    prefillData.bookingMode === "both" &&
    Array.isArray(prefillData.selectedServices) &&
    prefillData.selectedServices.length > 0
  ) {
    const names = prefillData.selectedServices
      .map((id) => SERVICE_ID_TO_ENQUIRY_TYPE[id] || id)
      .join(", ");
    notes.push(`Also interested in services: ${names}`);
  }
  return notes.join(" ");
}

export default function QuickEnquiryForm({ rooms = [], prefillData = {} }) {
  const today = useMemo(() => getIndiaTodayStr(), []);
  const tomorrow = useMemo(() => addDaysIso(today, 1), [today]);

  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [enquiryType, setEnquiryType] = useState(() =>
    resolveInitialEnquirySelection(prefillData)
  );
  const [roomTypeId, setRoomTypeId] = useState(() =>
    prefillData.room_type ? String(prefillData.room_type) : ""
  );
  const [checkIn, setCheckIn] = useState(() =>
    prefillData.check_in && prefillData.check_in >= today ? prefillData.check_in : today
  );
  const [checkOut, setCheckOut] = useState(() => {
    const seedIn =
      prefillData.check_in && prefillData.check_in >= today ? prefillData.check_in : today;
    if (prefillData.check_out && prefillData.check_out > seedIn) {
      return prefillData.check_out;
    }
    return addDaysIso(seedIn, 1);
  });
  const [eventDate, setEventDate] = useState(() =>
    prefillData.event_date && prefillData.event_date >= today ? prefillData.event_date : today
  );
  const [guests, setGuests] = useState(() => {
    const g = Number(prefillData.guests || 2);
    return Number.isInteger(g) && g >= 1 ? Math.min(g, 50) : 2;
  });
  const [additionalRequirements, setAdditionalRequirements] = useState(() =>
    resolveInitialNotes(prefillData)
  );
  const [websiteTrap, setWebsiteTrap] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef(null);
  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const submitLockRef = useRef(false);

  // Sync incoming navigation prefill cleanly when query params / route state change
  useEffect(() => {
    const nextType = resolveInitialEnquirySelection(prefillData);
    setEnquiryType(nextType);
    if (prefillData.room_type) {
      setRoomTypeId(String(prefillData.room_type));
    }
    if (prefillData.check_in && prefillData.check_in >= today) {
      setCheckIn(prefillData.check_in);
      if (prefillData.check_out && prefillData.check_out > prefillData.check_in) {
        setCheckOut(prefillData.check_out);
      } else {
        setCheckOut(addDaysIso(prefillData.check_in, 1));
      }
    }
    if (prefillData.guests) {
      const g = Number(prefillData.guests);
      if (Number.isInteger(g) && g >= 1) setGuests(Math.min(50, g));
    }
    const extra = resolveInitialNotes(prefillData);
    if (extra) setAdditionalRequirements(extra);
  }, [
    prefillData.enquiry_type,
    prefillData.room_type,
    prefillData.bookingMode,
    prefillData.selectedServices?.[0],
    prefillData.serviceQuery,
    prefillData.check_in,
    prefillData.check_out,
    prefillData.guests,
    prefillData.safariRequested,
    prefillData.message,
    today,
  ]);

  // Optional Cloudflare Turnstile widget
  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;
    let widgetId = null;

    const renderWidget = () => {
      if (window.turnstile && turnstileRef.current && widgetId === null) {
        widgetId = window.turnstile.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          theme: "light",
          callback: (token) => setTurnstileToken(token),
          "expired-callback": () => setTurnstileToken(""),
        });
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else if (!document.querySelector('script[src*="turnstile"]')) {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = renderWidget;
      document.head.appendChild(script);
    }

    return () => {
      if (window.turnstile && widgetId !== null) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [turnstileSiteKey]);

  const isAccommodation = enquiryType === "Room/Family Stay";

  const selectedRoomObj = useMemo(() => {
    if (!roomTypeId) return null;
    return rooms.find((r) => String(r.id) === String(roomTypeId)) || null;
  }, [rooms, roomTypeId]);

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    setFieldErrors((prev) => ({ ...prev, check_in: "", check_out: "" }));
    if (!checkOut || checkOut <= val) {
      setCheckOut(addDaysIso(val, 1));
    }
  };

  const validateForm = () => {
    const errors = {};
    const cleanName = guestName.trim();
    if (cleanName.length < 2) {
      errors.guest_name = "Please enter your full name.";
    }

    let digits = phone.replace(/\D/g, "");
    if (digits.startsWith("00") && digits.length > 10) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) digits = `91${digits.slice(1)}`;
    if (digits.length < 10 || digits.length > 15) {
      errors.phone = "Enter a valid 10 to 15 digit Mobile or WhatsApp number.";
    }

    const cleanEmail = guestEmail.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      errors.guest_email = "Please enter a valid email address or leave it blank.";
    }

    if (!ENQUIRY_TYPE_OPTIONS.includes(enquiryType)) {
      errors.enquiry_type = "Select an enquiry type.";
    }

    const guestCount = Number(guests);
    const maxAllowed = isAccommodation ? 12 : 50;
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > maxAllowed) {
      errors.guests = `Guest count must be between 1 and ${maxAllowed}.`;
    }

    if (isAccommodation) {
      if (!checkIn || checkIn < today) {
        errors.check_in = "Check-in date must be today or later.";
      }
      if (!checkOut || checkOut <= checkIn) {
        errors.check_out = "Check-out must be at least 1 night after check-in.";
      }
    } else if (!eventDate || eventDate < today) {
      errors.event_date = "Please choose a preferred date today or later.";
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    setSubmitError("");
    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (turnstileSiteKey && !turnstileToken) {
      setSubmitError("Please complete the human verification check before submitting.");
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const idempotencyKey = `enq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await submitBookingEnquiry({
        guest_name: guestName.trim(),
        phone: phone.trim(),
        guest_email: guestEmail.trim(),
        enquiry_type: enquiryType,
        room_type_id: isAccommodation && roomTypeId ? Number(roomTypeId) : null,
        room_type_name: isAccommodation && selectedRoomObj ? selectedRoomObj.name : "",
        check_in: isAccommodation ? checkIn : null,
        check_out: isAccommodation ? checkOut : null,
        event_date: !isAccommodation ? eventDate : null,
        guests: Number(guests),
        additional_requirements: additionalRequirements.trim(),
        source_path: window.location.pathname + window.location.search,
        website: websiteTrap,
        turnstileToken,
        idempotency_key: idempotencyKey,
      });

      setSubmittedResult(res);
      trackEvent("quick_enquiry_submitted", {
        enquiry_type: enquiryType,
        guests: Number(guests),
        email_sent: Boolean(res?.notifications?.email?.sent),
        whatsapp_auto_sent: Boolean(res?.notifications?.whatsapp?.sent),
      });
    } catch (err) {
      setSubmitError(err?.message || "Something went wrong while sending your enquiry.");
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const handleResetForNew = () => {
    setSubmittedResult(null);
    setSubmitError("");
    setFieldErrors({});
    setAdditionalRequirements("");
  };

  if (submittedResult?.enquiry) {
    const enq = submittedResult.enquiry;
    const emailNote = submittedResult.notifications?.email || {};
    const waNote = submittedResult.notifications?.whatsapp || {};
    const dateDisplay =
      enq.enquiry_type === "Room/Family Stay"
        ? `${enq.check_in} to ${enq.check_out}`
        : enq.event_date;

    return (
      <div className="mx-auto" style={{ maxWidth: "680px" }}>
        <div
          className="p-4 p-md-5 rounded border bg-paper"
          style={{ borderColor: "var(--accent)", boxShadow: "var(--shadow-subtle)" }}
          role="status"
        >
          <div className="d-flex align-items-center gap-2 text-accent x-small fw-bold text-uppercase tracking-wide mb-2">
            <CheckCircle2 size={16} aria-hidden="true" /> Enquiry Saved · {enq.status}
          </div>
          <h2 className="font-serif fs-2 text-ink mb-2">
            Thank You, {enq.guest_name}.
          </h2>
          <p className="small text-secondary-stone mb-4">
            We have received your enquiry under reference{" "}
            <strong className="text-ink">{enq.reference}</strong>. Our reception desk at{" "}
            {CONTACT_INFO.businessName} will respond shortly.
          </p>

          <div
            className="p-3 p-md-4 rounded border mb-4"
            style={{ backgroundColor: "var(--bg-linen)", borderColor: "var(--line)" }}
          >
            <div className="row g-3 small">
              <div className="col-sm-6">
                <div className="x-small text-muted-stone text-uppercase tracking-wide">Enquiry Type</div>
                <div className="fw-semibold text-ink">
                  {enq.enquiry_type}
                  {enq.room_type_name ? ` · ${enq.room_type_name}` : ""}
                </div>
              </div>
              <div className="col-sm-6">
                <div className="x-small text-muted-stone text-uppercase tracking-wide">Mobile / WhatsApp</div>
                <div className="fw-semibold text-ink">+{enq.phone}</div>
              </div>
              <div className="col-sm-6">
                <div className="x-small text-muted-stone text-uppercase tracking-wide">
                  {enq.enquiry_type === "Room/Family Stay" ? "Check-In → Check-Out" : "Preferred Date"}
                </div>
                <div className="fw-semibold text-ink">{dateDisplay}</div>
              </div>
              <div className="col-sm-6">
                <div className="x-small text-muted-stone text-uppercase tracking-wide">Guests</div>
                <div className="fw-semibold text-ink">{enq.guests}</div>
              </div>
              {enq.additional_requirements && (
                <div className="col-12">
                  <div className="x-small text-muted-stone text-uppercase tracking-wide">Notes</div>
                  <div className="text-secondary-stone">{enq.additional_requirements}</div>
                </div>
              )}
            </div>
          </div>

          {/* Transparent Delivery Statuses */}
          <div className="d-flex flex-column gap-2 x-small text-secondary-stone mb-4">
            <div className="d-flex align-items-center gap-2">
              {emailNote.sent ? (
                <CheckCircle2 size={14} className="text-success flex-shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle size={14} className="text-warning flex-shrink-0" aria-hidden="true" />
              )}
              <span>
                {emailNote.sent
                  ? `Automatic enquiry email sent to owner (${emailNote.recipient || CONTACT_INFO.email}).`
                  : `Enquiry saved safely in dashboard (email notification ${emailNote.status || "pending"}: ${emailNote.error || "check SMTP config"}).`}
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              {waNote.sent ? (
                <CheckCircle2 size={14} className="text-success flex-shrink-0" aria-hidden="true" />
              ) : (
                <MessageCircle size={14} className="text-accent flex-shrink-0" aria-hidden="true" />
              )}
              <span>
                {waNote.sent
                  ? "Automated WhatsApp Business alert delivered to the owner."
                  : "Want instant WhatsApp reply? Send this pre-filled enquiry directly on WhatsApp below."}
              </span>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {!waNote.sent && waNote.manualUrl && (
              <a
                href={waNote.manualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-subtle"
                onClick={() =>
                  trackEvent("whatsapp_click", {
                    source_section: "enquiry_manual_fallback",
                    enquiry_type: enq.enquiry_type,
                  })
                }
              >
                <MessageCircle size={15} aria-hidden="true" /> Send via WhatsApp
              </a>
            )}
            <a
              href={`${CONTACT_INFO.mailtoUrl}?subject=${encodeURIComponent(
                `Booking Enquiry ${enq.reference} (${enq.enquiry_type})`
              )}&body=${encodeURIComponent(
                `Hello ${CONTACT_INFO.businessName},\n\nReference: ${enq.reference}\nName: ${enq.guest_name}\nPhone: +${enq.phone}\nEnquiry Type: ${enq.enquiry_type}\nDates: ${dateDisplay}\nGuests: ${enq.guests}\n${
                  enq.additional_requirements ? `Notes: ${enq.additional_requirements}\n` : ""
                }`
              )}`}
              className="btn-stone-outline"
              onClick={() => trackEvent("email_click", { source_section: "enquiry_success" })}
            >
              <Mail size={14} aria-hidden="true" /> Email Owner
            </a>
            <a
              href={CONTACT_INFO.telUrl}
              className="btn-stone-outline"
              onClick={() => trackEvent("phone_call_click", { source_section: "enquiry_success" })}
            >
              <Phone size={14} aria-hidden="true" /> Call {CONTACT_INFO.phoneDisplay}
            </a>
            <button type="button" className="btn-stone-outline" onClick={handleResetForNew}>
              <RotateCcw size={14} aria-hidden="true" /> New Enquiry
            </button>
            <Link to="/suites" className="btn-espresso">
              Explore Rooms &amp; Tariff <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto" style={{ maxWidth: "720px" }}>
      <div
        className="p-4 p-md-5 rounded border bg-paper"
        style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-subtle)" }}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-4 border-bottom" style={{ borderColor: "var(--line)" }}>
          <div>
            <span className="x-small fw-bold text-uppercase tracking-wide text-accent d-inline-flex align-items-center gap-1">
              <Clock size={13} aria-hidden="true" /> Quick 30-Second Enquiry
            </span>
            <h2 className="font-serif fs-3 text-ink mb-0 mt-1">
              Tell Us About Your Stay or Event
            </h2>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <a
              href={`${CONTACT_INFO.mailtoUrl}?subject=${encodeURIComponent(`Quick Booking Enquiry - ${CONTACT_INFO.businessName}`)}`}
              className="x-small fw-semibold text-accent text-decoration-none d-inline-flex align-items-center gap-1"
              onClick={() => trackEvent("email_click", { source_section: "enquiry_header" })}
            >
              <Mail size={14} aria-hidden="true" /> Direct Email
            </a>
            <a
              href={`https://wa.me/${getOwnerWhatsappNumber()}?text=${encodeURIComponent(`Hello ${CONTACT_INFO.businessName}, I have a quick booking enquiry.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="x-small fw-semibold text-accent text-decoration-none d-inline-flex align-items-center gap-1"
              onClick={() => trackEvent("whatsapp_click", { source_section: "enquiry_header" })}
            >
              <MessageCircle size={14} aria-hidden="true" /> Direct WhatsApp
            </a>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Honeypot */}
          <div className="visually-hidden" aria-hidden="true">
            <label htmlFor="enq-website">Website</label>
            <input
              id="enq-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={websiteTrap}
              onChange={(e) => setWebsiteTrap(e.target.value)}
            />
          </div>

          <div className="row g-3">
            {/* 1. Full Name */}
            <div className="col-md-6">
              <label htmlFor="enq-guest-name" className="clean-label">
                Full Name *
              </label>
              <input
                id="enq-guest-name"
                type="text"
                required
                autoComplete="name"
                placeholder="e.g. Aarav Sharma"
                className={`clean-input ${fieldErrors.guest_name ? "is-invalid" : ""}`}
                value={guestName}
                onChange={(e) => {
                  setGuestName(e.target.value);
                  setFieldErrors((p) => ({ ...p, guest_name: "" }));
                }}
              />
              {fieldErrors.guest_name && (
                <div role="alert" className="x-small text-danger mt-1">
                  {fieldErrors.guest_name}
                </div>
              )}
            </div>

            {/* 2. Mobile / WhatsApp Number */}
            <div className="col-md-6">
              <label htmlFor="enq-phone" className="clean-label">
                Mobile / WhatsApp Number *
              </label>
              <input
                id="enq-phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                placeholder="e.g. +91 98765 43210"
                className={`clean-input ${fieldErrors.phone ? "is-invalid" : ""}`}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFieldErrors((p) => ({ ...p, phone: "" }));
                }}
              />
              {fieldErrors.phone && (
                <div role="alert" className="x-small text-danger mt-1">
                  {fieldErrors.phone}
                </div>
              )}
            </div>

            {/* 2B. Optional Guest Email */}
            <div className="col-12">
              <label htmlFor="enq-guest-email" className="clean-label d-inline-flex align-items-center gap-1">
                <Mail size={12} aria-hidden="true" /> Your Email Address (Optional — for email reply)
              </label>
              <input
                id="enq-guest-email"
                type="email"
                autoComplete="email"
                placeholder="e.g. guest@example.com (optional)"
                className={`clean-input ${fieldErrors.guest_email ? "is-invalid" : ""}`}
                value={guestEmail}
                onChange={(e) => {
                  setGuestEmail(e.target.value);
                  setFieldErrors((p) => ({ ...p, guest_email: "" }));
                }}
              />
              {fieldErrors.guest_email && (
                <div role="alert" className="x-small text-danger mt-1">
                  {fieldErrors.guest_email}
                </div>
              )}
            </div>

            {/* 3. Enquiry Type */}
            <div className="col-12 mt-3">
              <span id="enq-type-label" className="clean-label">
                Enquiry Type *
              </span>
              <div
                className="d-flex flex-wrap gap-2"
                role="radiogroup"
                aria-labelledby="enq-type-label"
              >
                {ENQUIRY_TYPE_OPTIONS.map((typeOption) => {
                  const selected = enquiryType === typeOption;
                  return (
                    <button
                      key={typeOption}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`pill-tab ${selected ? "active" : ""}`}
                      onClick={() => {
                        setEnquiryType(typeOption);
                        setFieldErrors((p) => ({
                          ...p,
                          enquiry_type: "",
                          check_in: "",
                          check_out: "",
                          event_date: "",
                          guests: "",
                        }));
                        if (typeOption === "Room/Family Stay" && guests > 12) {
                          setGuests(2);
                        }
                      }}
                    >
                      {typeOption}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.enquiry_type && (
                <div role="alert" className="x-small text-danger mt-1">
                  {fieldErrors.enquiry_type}
                </div>
              )}
            </div>

            {/* 4A. Conditional Accommodation Fields */}
            {isAccommodation ? (
              <>
                <div className="col-6 col-md-4">
                  <label htmlFor="enq-check-in" className="clean-label d-inline-flex align-items-center gap-1">
                    <Calendar size={12} aria-hidden="true" /> Check-In *
                  </label>
                  <input
                    id="enq-check-in"
                    type="date"
                    min={today}
                    required
                    className={`clean-input ${fieldErrors.check_in ? "is-invalid" : ""}`}
                    value={checkIn}
                    onChange={(e) => handleCheckInChange(e.target.value)}
                  />
                  {fieldErrors.check_in && (
                    <div role="alert" className="x-small text-danger mt-1">
                      {fieldErrors.check_in}
                    </div>
                  )}
                </div>

                <div className="col-6 col-md-4">
                  <label htmlFor="enq-check-out" className="clean-label d-inline-flex align-items-center gap-1">
                    <Calendar size={12} aria-hidden="true" /> Check-Out *
                  </label>
                  <input
                    id="enq-check-out"
                    type="date"
                    min={addDaysIso(checkIn || today, 1)}
                    required
                    className={`clean-input ${fieldErrors.check_out ? "is-invalid" : ""}`}
                    value={checkOut}
                    onChange={(e) => {
                      setCheckOut(e.target.value);
                      setFieldErrors((p) => ({ ...p, check_out: "" }));
                    }}
                  />
                  {fieldErrors.check_out && (
                    <div role="alert" className="x-small text-danger mt-1">
                      {fieldErrors.check_out}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label htmlFor="enq-guests" className="clean-label d-inline-flex align-items-center gap-1">
                    <Users size={12} aria-hidden="true" /> Guests *
                  </label>
                  <select
                    id="enq-guests"
                    className={`clean-select ${fieldErrors.guests ? "is-invalid" : ""}`}
                    value={guests}
                    onChange={(e) => {
                      setGuests(Number(e.target.value));
                      setFieldErrors((p) => ({ ...p, guests: "" }));
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.guests && (
                    <div role="alert" className="x-small text-danger mt-1">
                      {fieldErrors.guests}
                    </div>
                  )}
                </div>

                <div className="col-12">
                  <label htmlFor="enq-room-type" className="clean-label d-inline-flex align-items-center gap-1">
                    <BedDouble size={12} aria-hidden="true" /> Preferred Room / BHK (Optional)
                  </label>
                  <select
                    id="enq-room-type"
                    className="clean-select"
                    value={roomTypeId}
                    onChange={(e) => setRoomTypeId(e.target.value)}
                  >
                    <option value="">Any Available Room / Help Me Choose</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} · ₹{Number(r.price_per_night).toLocaleString("en-IN")}/night (Max {r.max_guests})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              /* 4B. Conditional Service / Event Fields */
              <>
                <div className="col-md-6">
                  <label htmlFor="enq-event-date" className="clean-label d-inline-flex align-items-center gap-1">
                    <Calendar size={12} aria-hidden="true" /> Preferred Date *
                  </label>
                  <input
                    id="enq-event-date"
                    type="date"
                    min={today}
                    required
                    className={`clean-input ${fieldErrors.event_date ? "is-invalid" : ""}`}
                    value={eventDate}
                    onChange={(e) => {
                      setEventDate(e.target.value);
                      setFieldErrors((p) => ({ ...p, event_date: "" }));
                    }}
                  />
                  {fieldErrors.event_date && (
                    <div role="alert" className="x-small text-danger mt-1">
                      {fieldErrors.event_date}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="enq-guests-event" className="clean-label d-inline-flex align-items-center gap-1">
                    <Users size={12} aria-hidden="true" /> Expected Guests *
                  </label>
                  <input
                    id="enq-guests-event"
                    type="number"
                    min={1}
                    max={50}
                    required
                    className={`clean-input ${fieldErrors.guests ? "is-invalid" : ""}`}
                    value={guests}
                    onChange={(e) => {
                      setGuests(e.target.value ? Number(e.target.value) : "");
                      setFieldErrors((p) => ({ ...p, guests: "" }));
                    }}
                  />
                  {fieldErrors.guests && (
                    <div role="alert" className="x-small text-danger mt-1">
                      {fieldErrors.guests}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 5. Optional Additional Requirements */}
            <div className="col-12">
              <label htmlFor="enq-requirements" className="clean-label d-inline-flex align-items-center gap-1">
                <Sparkles size={12} aria-hidden="true" /> Additional Requirements (Optional)
              </label>
              <textarea
                id="enq-requirements"
                rows={3}
                maxLength={1500}
                placeholder="e.g. Early morning tea before Corbett safari, home-style meals, extra bedding, or timing notes..."
                className="clean-textarea"
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
              />
            </div>
          </div>

          {turnstileSiteKey && (
            <div className="mt-3">
              <div ref={turnstileRef} />
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mt-3 p-3 rounded d-flex align-items-start gap-2 small bg-danger-subtle text-danger border border-danger-subtle"
            >
              <AlertCircle size={16} className="flex-shrink-0 mt-1" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="mt-4">
            <button
              type="submit"
              disabled={submitting}
              className="btn-espresso w-100 py-3 justify-content-center"
            >
              {submitting ? (
                "Sending Enquiry..."
              ) : (
                <>
                  <Send size={15} aria-hidden="true" /> Send Booking Enquiry
                </>
              )}
            </button>
          </div>

          <p className="x-small text-muted-stone text-center mt-3 mb-0">
            No payment or email required upfront · Saved securely at {CONTACT_INFO.businessName}, Bailpokhra, Ramnagar.
          </p>
        </form>
      </div>
    </div>
  );
}
