import React, { useEffect, useState, useRef } from "react";
import {
  Star,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Send,
  ArrowLeft,
  Lock,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import { Link } from "../context/RouterContext";
import {
  submitGuestFeedback,
  validateFeedbackInvitationToken,
} from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Exceptional",
};

function StarRatingInput({ id, label, value, onChange, disabled = false }) {
  const [hovered, setHovered] = useState(0);
  const activeVal = hovered || value;

  return (
    <div className="p-3 rounded border bg-white" style={{ borderColor: "var(--line)" }}>
      <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
        <label htmlFor={`${id}-star-1`} className="small fw-semibold text-ink mb-0">
          {label} <span className="text-danger">*</span>
        </label>
        <span className="x-small fw-semibold text-accent">
          {value > 0 ? `${value} / 5 · ${RATING_LABELS[value]}` : "Select rating"}
        </span>
      </div>
      <div
        className="d-flex align-items-center gap-1"
        role="radiogroup"
        aria-label={label}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(Math.min(5, (value || 0) + 1));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(Math.max(1, (value || 2) - 1));
          }
        }}
      >
        {[1, 2, 3, 4, 5].map((starNum) => {
          const filled = starNum <= activeVal;
          return (
            <button
              key={starNum}
              id={`${id}-star-${starNum}`}
              type="button"
              role="radio"
              aria-checked={value === starNum}
              aria-label={`${label}: ${starNum} out of 5 stars (${RATING_LABELS[starNum]})`}
              disabled={disabled}
              className="btn btn-sm p-1 border-0 bg-transparent"
              onMouseEnter={() => setHovered(starNum)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => onChange(starNum)}
            >
              <Star
                size={24}
                fill={filled ? "#B68C43" : "none"}
                color={filled ? "#B68C43" : "#9AA59E"}
                strokeWidth={1.75}
                aria-hidden="true"
                focusable="false"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FeedbackPage() {
  const [inviteToken, setInviteToken] = useState("");
  const [tokenInfo, setTokenInfo] = useState(null);
  const [validatingToken, setValidatingToken] = useState(false);

  const [form, setForm] = useState({
    guest_name: "",
    display_name: "",
    guest_email: "",
    booking_reference: "",
    overall_rating: 0,
    cleanliness_rating: 0,
    hospitality_rating: 0,
    food_rating: 0,
    facilities_rating: 0,
    review_title: "",
    review_text: "",
    private_suggestions: "",
    publication_consent: false,
    honeypot: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedResult, setSubmittedResult] = useState(null);
  const turnstileRef = useRef(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || "");
    const rawToken = params.get("token") || "";
    if (!rawToken) return;

    setInviteToken(rawToken);
    setValidatingToken(true);
    validateFeedbackInvitationToken(rawToken)
      .then((res) => {
        setTokenInfo(res);
        if (res?.valid) {
          setForm((prev) => ({
            ...prev,
            guest_name: prev.guest_name || res.guestName || "",
            display_name: prev.display_name || res.guestName || "",
            booking_reference: res.bookingReference || prev.booking_reference,
          }));
        }
      })
      .finally(() => setValidatingToken(false));
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;
    let widgetId = null;

    const renderWidget = () => {
      if (window.turnstile && turnstileRef.current) {
        widgetId = window.turnstile.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          callback: (tok) => setTurnstileToken(tok),
          "expired-callback": () => setTurnstileToken(""),
        });
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        document.head.appendChild(script);
      }
    }

    return () => {
      if (widgetId !== null && window.turnstile) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [turnstileSiteKey]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");

    if (form.guest_name.trim().length < 2) {
      setSubmitError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.guest_email.trim())) {
      setSubmitError("Please enter a valid email address.");
      return;
    }
    if (
      !form.overall_rating ||
      !form.cleanliness_rating ||
      !form.hospitality_rating ||
      !form.food_rating ||
      !form.facilities_rating
    ) {
      setSubmitError("Please rate all 5 hospitality categories from 1 to 5 stars.");
      return;
    }
    if (form.review_title.trim().length < 2) {
      setSubmitError("Please provide a short title summarizing your review.");
      return;
    }
    if (form.review_text.trim().length < 10) {
      setSubmitError("Please write at least 10 characters in your detailed feedback.");
      return;
    }
    if (turnstileSiteKey && !turnstileToken) {
      setSubmitError("Please complete the security verification check.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitGuestFeedback({
        ...form,
        display_name: form.display_name.trim() || form.guest_name.trim(),
        token: inviteToken || undefined,
        turnstileToken: turnstileToken || undefined,
      });
      setSubmittedResult(result);
    } catch (err) {
      setSubmitError(err?.message || "Could not submit your feedback right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Guest Feedback & Reviews"
        title="Share Your"
        highlight="Experience."
        subtitle="Your honest impressions help Mulberry Homestays maintain genuine warmth, cleanliness, and calm hospitality."
      />

      <section className="section-pad bg-linen">
        <div className="container" style={{ maxWidth: "820px" }}>
          {validatingToken && (
            <div className="p-3 mb-4 rounded border bg-paper small text-secondary-stone">
              Verifying your stay feedback link...
            </div>
          )}

          {tokenInfo && !tokenInfo.valid && tokenInfo.error && (
            <div className="p-3 mb-4 rounded border bg-warning-subtle text-warning-emphasis small d-flex align-items-start gap-2">
              <AlertCircle size={16} className="mt-1 flex-shrink-0" />
              <div>{tokenInfo.error}</div>
            </div>
          )}

          {tokenInfo?.valid && (
            <div
              className="p-3 mb-4 rounded border bg-success-subtle text-success-emphasis small d-flex align-items-start gap-2"
              style={{ borderColor: "#b8d4bf" }}
            >
              <ShieldCheck size={17} className="mt-1 flex-shrink-0" />
              <div>
                <strong>Stay Link Verified:</strong> {tokenInfo.bookingReference} · {tokenInfo.roomTypeName} ({tokenInfo.checkIn} to {tokenInfo.checkOut}).{" "}
                {tokenInfo.alreadySubmitted
                  ? "A verified stay review has already been submitted for this booking."
                  : "Enter the email address used for your reservation to publish a Verified Stay review upon approval."}
              </div>
            </div>
          )}

          {submittedResult ? (
            <div
              className="p-4 p-md-5 rounded border bg-paper text-center"
              style={{ borderColor: "var(--line)" }}
              role="status"
            >
              <CheckCircle2 size={38} className="text-accent mb-3" />
              <h2 className="font-serif fs-3 text-ink mb-2">Feedback Received</h2>
              <p className="text-secondary-stone mb-3" style={{ maxWidth: "560px", margin: "0 auto" }}>
                Thank you for sharing your experience with Mulberry Homestays. Your feedback has been received and will be reviewed by our management team.
              </p>
              <div className="d-inline-flex align-items-center gap-2 x-small text-muted-stone mb-4 px-3 py-1 rounded bg-linen border">
                {submittedResult.isVerifiedStay ? (
                  <>
                    <ShieldCheck size={14} className="text-accent" /> Verified Completed Stay Recorded · Status: Pending Moderation
                  </>
                ) : (
                  <>Status: Pending Management Review</>
                )}
              </div>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                <Link to="/" className="btn-espresso">
                  <ArrowLeft size={14} /> Return to Homepage
                </Link>
                <Link to="/reserve" className="btn-stone-outline">
                  Book Another Stay
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-4 p-md-5 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <form onSubmit={handleSubmit} noValidate>
                {/* Honeypot anti-bot field */}
                <div style={{ position: "absolute", left: "-9999px", opacity: 0 }} aria-hidden="true">
                  <label htmlFor="fb-website-trap">Leave empty</label>
                  <input
                    id="fb-website-trap"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.honeypot}
                    onChange={(e) => setForm((p) => ({ ...p, honeypot: e.target.value }))}
                  />
                </div>

                <div className="mb-4 pb-3 border-bottom" style={{ borderColor: "var(--line)" }}>
                  <h2 className="font-serif fs-4 text-ink mb-1">1. Guest &amp; Stay Details</h2>
                  <p className="x-small text-muted-stone mb-0">
                    Provide your booking reference and booking email to qualify for a <strong>Verified Stay</strong> badge once checked out. Your email address is never shown publicly.
                  </p>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label htmlFor="fb-guest-name" className="clean-label">
                      Guest Full Name <span className="text-danger">*</span>
                    </label>
                    <input
                      id="fb-guest-name"
                      type="text"
                      required
                      disabled={submitting}
                      className="clean-input"
                      placeholder="e.g. Rohan Sharma"
                      value={form.guest_name}
                      onChange={(e) => setForm((p) => ({ ...p, guest_name: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="fb-display-name" className="clean-label">
                      Public Display Name (Optional)
                    </label>
                    <input
                      id="fb-display-name"
                      type="text"
                      disabled={submitting}
                      className="clean-input"
                      placeholder="e.g. Rohan S. (defaults to Full Name)"
                      value={form.display_name}
                      onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="fb-guest-email" className="clean-label">
                      Email Address <span className="text-danger">*</span>
                    </label>
                    <input
                      id="fb-guest-email"
                      type="email"
                      required
                      disabled={submitting}
                      className="clean-input"
                      placeholder="you@example.com"
                      value={form.guest_email}
                      onChange={(e) => setForm((p) => ({ ...p, guest_email: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="fb-booking-ref" className="clean-label">
                      Booking Reference ID (For Stay Verification)
                    </label>
                    <input
                      id="fb-booking-ref"
                      type="text"
                      disabled={submitting || Boolean(tokenInfo?.valid)}
                      className="clean-input"
                      placeholder="e.g. MB-20261216-..."
                      value={form.booking_reference}
                      onChange={(e) => setForm((p) => ({ ...p, booking_reference: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="mb-4 pb-3 border-bottom" style={{ borderColor: "var(--line)" }}>
                  <h2 className="font-serif fs-4 text-ink mb-1">2. Rate Your Stay</h2>
                  <p className="x-small text-muted-stone mb-0">
                    All ratings range from 1 star (Poor) to 5 stars (Exceptional).
                  </p>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-12">
                    <StarRatingInput
                      id="fb-overall"
                      label="Overall Experience Rating"
                      value={form.overall_rating}
                      onChange={(v) => setForm((p) => ({ ...p, overall_rating: v }))}
                      disabled={submitting}
                    />
                  </div>
                  <div className="col-md-6">
                    <StarRatingInput
                      id="fb-cleanliness"
                      label="Room Cleanliness"
                      value={form.cleanliness_rating}
                      onChange={(v) => setForm((p) => ({ ...p, cleanliness_rating: v }))}
                      disabled={submitting}
                    />
                  </div>
                  <div className="col-md-6">
                    <StarRatingInput
                      id="fb-hospitality"
                      label="Staff & Hospitality"
                      value={form.hospitality_rating}
                      onChange={(v) => setForm((p) => ({ ...p, hospitality_rating: v }))}
                      disabled={submitting}
                    />
                  </div>
                  <div className="col-md-6">
                    <StarRatingInput
                      id="fb-food"
                      label="Food & Dining"
                      value={form.food_rating}
                      onChange={(v) => setForm((p) => ({ ...p, food_rating: v }))}
                      disabled={submitting}
                    />
                  </div>
                  <div className="col-md-6">
                    <StarRatingInput
                      id="fb-facilities"
                      label="Facilities & Pool / Grounds"
                      value={form.facilities_rating}
                      onChange={(v) => setForm((p) => ({ ...p, facilities_rating: v }))}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="mb-4 pb-3 border-bottom" style={{ borderColor: "var(--line)" }}>
                  <h2 className="font-serif fs-4 text-ink mb-1">3. Your Written Review &amp; Suggestions</h2>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-12">
                    <label htmlFor="fb-review-title" className="clean-label">
                      Overall Review Title <span className="text-danger">*</span>
                    </label>
                    <input
                      id="fb-review-title"
                      type="text"
                      required
                      maxLength={140}
                      disabled={submitting}
                      className="clean-input"
                      placeholder="e.g. Peaceful family stay close to Corbett"
                      value={form.review_title}
                      onChange={(e) => setForm((p) => ({ ...p, review_title: e.target.value }))}
                    />
                  </div>
                  <div className="col-12">
                    <label htmlFor="fb-review-text" className="clean-label">
                      Detailed Feedback <span className="text-danger">*</span>
                    </label>
                    <textarea
                      id="fb-review-text"
                      rows={4}
                      required
                      maxLength={3000}
                      disabled={submitting}
                      className="clean-textarea"
                      placeholder="Tell future guests about your room, meals, surroundings, and overall stay..."
                      value={form.review_text}
                      onChange={(e) => setForm((p) => ({ ...p, review_text: e.target.value }))}
                    />
                  </div>
                  <div className="col-12">
                    <label htmlFor="fb-private-suggestions" className="clean-label d-inline-flex align-items-center gap-1">
                      <Lock size={12} className="text-accent" /> Private Suggestions for Improvement (Optional — Internal Only)
                    </label>
                    <textarea
                      id="fb-private-suggestions"
                      rows={3}
                      maxLength={2000}
                      disabled={submitting}
                      className="clean-textarea"
                      placeholder="Optional note visible only to Mulberry Homestays management, never published online..."
                      value={form.private_suggestions}
                      onChange={(e) => setForm((p) => ({ ...p, private_suggestions: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="p-3 rounded border bg-linen mb-4" style={{ borderColor: "var(--line)" }}>
                  <div className="form-check">
                    <input
                      id="fb-publication-consent"
                      type="checkbox"
                      className="form-check-input"
                      disabled={submitting}
                      checked={form.publication_consent}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, publication_consent: e.target.checked }))
                      }
                    />
                    <label htmlFor="fb-publication-consent" className="form-check-label small text-ink">
                      I consent to publishing my display name, star ratings, review title, and detailed feedback on the {CONTACT_INFO.businessName} website after moderation review. (Unchecking keeps your feedback completely private.)
                    </label>
                  </div>
                </div>

                {turnstileSiteKey && <div ref={turnstileRef} className="mb-3" />}

                {submitError && (
                  <div role="alert" className="p-3 rounded bg-danger-subtle text-danger small mb-3 d-flex align-items-start gap-2">
                    <AlertCircle size={16} className="mt-1 flex-shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                  <span className="x-small text-muted-stone">
                    All reviews are moderated for authenticity before appearing publicly.
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-espresso px-4 py-2"
                  >
                    <Send size={14} /> {submitting ? "Submitting Feedback..." : "Submit Guest Feedback"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
