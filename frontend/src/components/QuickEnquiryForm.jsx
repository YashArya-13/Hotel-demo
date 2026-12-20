import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Calendar,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  RotateCcw,
} from "lucide-react";
import {
  getIndiaTodayStr,
  submitBookingEnquiry,
} from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { trackEvent } from "../utils/analytics";

function addDaysIso(isoDate, days) {
  const base = new Date(`${isoDate}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export default function QuickEnquiryForm({ prefillData = {} }) {
  const today = useMemo(() => getIndiaTodayStr(), []);

  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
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
  const [websiteTrap, setWebsiteTrap] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef(null);
  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (prefillData.check_in && prefillData.check_in >= today) {
      setCheckIn(prefillData.check_in);
      if (prefillData.check_out && prefillData.check_out > prefillData.check_in) {
        setCheckOut(prefillData.check_out);
      } else {
        setCheckOut(addDaysIso(prefillData.check_in, 1));
      }
    }
  }, [prefillData.check_in, prefillData.check_out, today]);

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

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    setFieldErrors((prev) => ({ ...prev, check_in: "", check_out: "" }));
    if (val && (!checkOut || checkOut <= val)) {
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

    if (!checkIn || checkIn < today) {
      errors.check_in = "Check-in date must be today or later.";
    }
    if (!checkOut || !checkIn || checkOut <= checkIn) {
      errors.check_out = "Check-out date must be after check-in.";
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
      setSubmitError("Please complete the verification check before submitting.");
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const idempotencyKey = `enq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await submitBookingEnquiry({
        guest_name: guestName.trim(),
        phone: phone.trim(),
        check_in: checkIn,
        check_out: checkOut,
        source_path: window.location.pathname + window.location.search,
        website: websiteTrap,
        turnstileToken,
        idempotency_key: idempotencyKey,
      });

      setSubmittedResult(res);

      const waNote = res?.notifications?.whatsapp || {};
      if (!waNote.sent && waNote.manualUrl && typeof window !== "undefined") {
        window.open(waNote.manualUrl, "_blank", "noopener,noreferrer");
      }

      trackEvent("quick_enquiry_submitted", {
        email_sent: Boolean(res?.notifications?.email?.sent),
        whatsapp_auto_sent: Boolean(waNote.sent),
      });
    } catch (err) {
      setSubmitError(err?.message || "Unable to submit your enquiry right now. Please try again.");
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const handleResetForNew = () => {
    setSubmittedResult(null);
    setSubmitError("");
    setFieldErrors({});
  };

  if (submittedResult?.enquiry) {
    const enq = submittedResult.enquiry;
    const waNote = submittedResult.notifications?.whatsapp || {};

    return (
      <div className="mx-auto" style={{ maxWidth: "520px" }}>
        <div
          className="p-4 p-md-5 rounded border bg-paper text-center"
          style={{ borderColor: "var(--accent)", boxShadow: "var(--shadow-subtle)" }}
          role="status"
        >
          <div className="d-inline-flex align-items-center justify-content-center gap-2 text-accent x-small fw-bold text-uppercase tracking-wide mb-2">
            <CheckCircle2 size={18} aria-hidden="true" /> Enquiry Received
          </div>
          <h2 className="font-serif fs-3 text-ink mb-2">
            Thank You, {enq.guest_name}.
          </h2>
          <p className="small text-secondary-stone mb-4">
            Your enquiry (<strong className="text-ink">{enq.reference}</strong>) for{" "}
            <strong className="text-ink">{enq.check_in}</strong> to{" "}
            <strong className="text-ink">{enq.check_out}</strong> has been saved. Our team will contact you shortly on{" "}
            <strong className="text-ink">+{enq.phone}</strong>.
          </p>

          <div className="d-flex flex-column gap-2">
            {!waNote.sent && waNote.manualUrl && (
              <a
                href={waNote.manualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-espresso w-100 py-3 justify-content-center"
                onClick={() =>
                  trackEvent("whatsapp_click", { source_section: "enquiry_manual_fallback" })
                }
              >
                <MessageCircle size={16} aria-hidden="true" /> Send on WhatsApp ({CONTACT_INFO.whatsappDisplay})
              </a>
            )}
            <button
              type="button"
              className="btn-stone-outline w-100 py-2 justify-content-center"
              onClick={handleResetForNew}
            >
              <RotateCcw size={14} aria-hidden="true" /> Send Another Enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto" style={{ maxWidth: "520px" }}>
      <div
        className="p-4 p-md-5 rounded border bg-paper"
        style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-subtle)" }}
      >
        <form onSubmit={handleSubmit} noValidate>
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
            <div className="col-12">
              <label htmlFor="enq-guest-name" className="clean-label">
                Full Name *
              </label>
              <input
                id="enq-guest-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Enter your full name"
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

            <div className="col-12">
              <label htmlFor="enq-phone" className="clean-label">
                Mobile / WhatsApp Number *
              </label>
              <input
                id="enq-phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                placeholder="+91 98765 43210"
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

            <div className="col-6">
              <label htmlFor="enq-check-in" className="clean-label d-inline-flex align-items-center gap-1">
                <Calendar size={12} aria-hidden="true" /> Check-in Date *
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

            <div className="col-6">
              <label htmlFor="enq-check-out" className="clean-label d-inline-flex align-items-center gap-1">
                <Calendar size={12} aria-hidden="true" /> Check-out Date *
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
        </form>
      </div>
    </div>
  );
}
