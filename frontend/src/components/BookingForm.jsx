import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  createBooking,
  validateReservationInput,
  getSavedBookings,
  resolveRoomImage,
  buildOwnerWhatsappUrl,
  buildCustomerWhatsappUrl,
  buildCustomerMailtoUrl,
  dispatchBookingPdf,
} from "../services/hotelService";
import { generateBookingPdf } from "../utils/bookingPdf";
import { useCurrency } from "../context/CurrencyContext";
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

const getTodayStr = () => new Date().toISOString().slice(0, 10);
const getTomorrowStr = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function BookingForm({ rooms, prefillData, hideTitle = false }) {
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
    website: "", // Honeypot trap field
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

  const [paymentOption, setPaymentOption] = useState("hotel");
  const [safariRequested, setSafariRequested] = useState(false);
  const [transferRequested, setTransferRequested] = useState(false);
  const [celebrationRequested, setCelebrationRequested] = useState(false);

  const lastSubmittedRef = useRef("");
  const today = getTodayStr();
  const turnstileEnabled = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim());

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
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const currentRoom = useMemo(
    () => rooms.find((r) => String(r.id) === String(form.room_type)) || rooms[0],
    [rooms, form.room_type]
  );

  const calculation = useMemo(() => {
    if (!form.check_in || !form.check_out || !currentRoom) return null;
    const start = new Date(form.check_in);
    const end = new Date(form.check_out);
    const nights = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
    if (isNaN(nights) || nights <= 0) return null;
    const nightly = Number(currentRoom.price_per_night) || 0;
    const total = nightly * nights;
    return { nights, nightly, total, deposit: Math.round(total * 0.1) };
  }, [form.check_in, form.check_out, currentRoom]);

  async function handleSharePdfToCustomer() {
    if (!created || !pdfArtifact) return;
    if (navigator.canShare && navigator.canShare({ files: [pdfArtifact.file] })) {
      try {
        await navigator.share({
          title: `Mulberry Hotel Reservation ${created.reference}`,
          text: `Reservation PDF (${created.status}) for ${created.guest_name}`,
          files: [pdfArtifact.file],
        });
        return;
      } catch {
        // Fallback smoothly to WhatsApp link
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

    // Honeypot check
    if (form.website.trim()) {
      return setError("Automated submission rejected.");
    }

    if (turnstileEnabled && !turnstileToken) {
      return setError("Please complete the human verification challenge before submitting.");
    }

    const extras = [];
    if (safariRequested) extras.push("Jim Corbett Safari permit coordination");
    if (transferRequested) extras.push("Private airport / station chauffeur");
    if (celebrationRequested) extras.push("Celebration arrangement");

    const paymentLabel =
      paymentOption === "card_deposit" ? "10% Priority Guarantee Requested" : "Pay on Arrival";

    const candidatePayload = {
      guest_name: form.guest_name,
      email: form.email,
      phone: form.phone,
      room_type: Number(form.room_type),
      check_in: form.check_in,
      check_out: form.check_out,
      guests: Number(form.guests),
      payment_mode: paymentLabel,
      extras,
      notes: (form.message || "").trim(),
      message: [(form.message || "").trim(), `[${[...extras, paymentLabel].join("; ")}]`]
        .filter(Boolean)
        .join("\n"),
    };

    const validationErrors = validateReservationInput(candidatePayload);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return setError(Object.values(validationErrors)[0]);
    }

    // Duplicate submission prevention
    const signature = [
      form.guest_name.trim().toLowerCase(),
      form.email.trim().toLowerCase(),
      form.phone.replace(/\D/g, ""),
      form.room_type,
      form.check_in,
      form.check_out,
      form.guests,
      extras.join(","),
    ].join("|");

    if (lastSubmittedRef.current === signature && created) {
      return setError(
        `Reservation ${created.reference} for these exact details was already submitted. Modify your dates or suite if creating a new booking.`
      );
    }

    setIsSubmitting(true);
    setCreated(null);
    setPdfArtifact(null);
    setDeliveryStatus(null);
    setOwnerWaUrl("");

    try {
      const result = createBooking(candidatePayload);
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

      // Open Owner WhatsApp immediately inside submit interaction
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
        emailProvider: dispatchRes?.email?.provider || "",
        pdfAttached: Boolean(dispatchRes?.email?.pdfAttached),
        emailNote: dispatchRes?.email?.note || "",
        emailReason: dispatchRes?.email?.reason || "",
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
    const title = encodeURIComponent(`Stay at Mulberry Hotel (${bookingData.room_type_name})`);
    const details = encodeURIComponent(
      `Reference: ${bookingData.reference || `#${bookingData.id}`}\nStatus: ${bookingData.status || "Pending Confirmation"}\nGuest: ${bookingData.guest_name}\nSuite: ${bookingData.room_type_name}`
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
                Selected Suite
              </div>

              {currentRoom && (
                <>
                  <div className="rounded overflow-hidden mb-3 border" style={{ borderColor: "var(--line)", aspectRatio: "16 / 10" }}>
                    <img
                      src={resolveRoomImage(currentRoom)}
                      alt={currentRoom.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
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
              )}

              {calculation && (
                <div className="p-3 rounded border mb-4" style={{ background: "var(--bg-paper)", borderColor: "var(--line)" }}>
                  <div className="d-flex justify-content-between small text-secondary-stone mb-1">
                    <span>
                      {formatPrice(calculation.nightly)} × {calculation.nights}{" "}
                      {calculation.nights === 1 ? "night" : "nights"}
                    </span>
                    <span>{formatPrice(calculation.total)}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-baseline pt-2 mt-2 border-top" style={{ borderColor: "var(--line)" }}>
                    <span className="x-small text-uppercase tracking-wide text-muted-stone">Estimated Total</span>
                    <strong className="font-serif fs-4 text-ink">{formatPrice(calculation.total)}</strong>
                  </div>
                  <div className="x-small text-muted-stone mt-1">
                    Initial Status: <strong className="text-accent">Pending Confirmation</strong>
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
            <form onSubmit={submit} noValidate>
              {/* Hidden Honeypot Anti-Bot Field */}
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
                  <label className="clean-label">Full Name *</label>
                  <input
                    type="text"
                    required
                    className={`clean-input ${fieldErrors.guest_name ? "border-danger" : ""}`}
                    placeholder="e.g. Vikram Singhania"
                    value={form.guest_name}
                    onChange={(e) => update("guest_name", e.target.value)}
                  />
                  {fieldErrors.guest_name && (
                    <div className="x-small text-danger mt-1">{fieldErrors.guest_name}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="clean-label">Contact Number / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    className={`clean-input ${fieldErrors.phone ? "border-danger" : ""}`}
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                  {fieldErrors.phone && (
                    <div className="x-small text-danger mt-1">{fieldErrors.phone}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="clean-label">Customer Email (For PDF Attachment) *</label>
                  <input
                    type="email"
                    required
                    className={`clean-input ${fieldErrors.email ? "border-danger" : ""}`}
                    placeholder="guest@example.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                  {fieldErrors.email && (
                    <div className="x-small text-danger mt-1">{fieldErrors.email}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="clean-label">Suite / Villa *</label>
                  <select
                    required
                    className={`clean-select ${fieldErrors.room_type ? "border-danger" : ""}`}
                    value={form.room_type}
                    onChange={(e) => update("room_type", e.target.value)}
                  >
                    <option value="">Choose suite</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} · {formatPrice(r.price_per_night)}/n
                      </option>
                    ))}
                  </select>
                  {fieldErrors.room_type && (
                    <div className="x-small text-danger mt-1">{fieldErrors.room_type}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label className="clean-label">Check-In *</label>
                  <input
                    type="date"
                    required
                    min={today}
                    className={`clean-input ${fieldErrors.check_in ? "border-danger" : ""}`}
                    value={form.check_in}
                    onChange={(e) => update("check_in", e.target.value)}
                  />
                  {fieldErrors.check_in && (
                    <div className="x-small text-danger mt-1">{fieldErrors.check_in}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label className="clean-label">Check-Out *</label>
                  <input
                    type="date"
                    required
                    min={form.check_in || today}
                    className={`clean-input ${fieldErrors.check_out ? "border-danger" : ""}`}
                    value={form.check_out}
                    onChange={(e) => update("check_out", e.target.value)}
                  />
                  {fieldErrors.check_out && (
                    <div className="x-small text-danger mt-1">{fieldErrors.check_out}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label className="clean-label">Guests</label>
                  <select
                    className={`clean-select ${fieldErrors.guests ? "border-danger" : ""}`}
                    value={form.guests}
                    onChange={(e) => update("guests", e.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.guests && (
                    <div className="x-small text-danger mt-1">{fieldErrors.guests}</div>
                  )}
                </div>

                <div className="col-12 mt-2">
                  <label className="clean-label">Payment Preference</label>
                  <div className="row g-2">
                    <div className="col-md-6">
                      <label className={`choice-box ${paymentOption === "hotel" ? "selected" : ""}`}>
                        <input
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
                      <label className={`choice-box ${paymentOption === "card_deposit" ? "selected" : ""}`}>
                        <input
                          type="radio"
                          name="paymentOption"
                          value="card_deposit"
                          checked={paymentOption === "card_deposit"}
                          onChange={() => setPaymentOption("card_deposit")}
                        />
                        <div>
                          <div className="small fw-medium text-ink d-flex align-items-center gap-1">
                            <CreditCard size={13} className="text-accent" /> 10% Priority Guarantee
                          </div>
                          <div className="x-small text-muted-stone">Hold request via owner confirmation.</div>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <label className="clean-label">Selected Services</label>
                  <div className="row g-2">
                    <div className="col-md-4">
                      <label className={`choice-box ${safariRequested ? "selected" : ""}`}>
                        <input
                          type="checkbox"
                          checked={safariRequested}
                          onChange={(e) => setSafariRequested(e.target.checked)}
                        />
                        <span className="x-small text-ink">Corbett Safari</span>
                      </label>
                    </div>
                    <div className="col-md-4">
                      <label className={`choice-box ${transferRequested ? "selected" : ""}`}>
                        <input
                          type="checkbox"
                          checked={transferRequested}
                          onChange={(e) => setTransferRequested(e.target.checked)}
                        />
                        <span className="x-small text-ink">Pickup Transfer</span>
                      </label>
                    </div>
                    <div className="col-md-4">
                      <label className={`choice-box ${celebrationRequested ? "selected" : ""}`}>
                        <input
                          type="checkbox"
                          checked={celebrationRequested}
                          onChange={(e) => setCelebrationRequested(e.target.checked)}
                        />
                        <span className="x-small text-ink">Celebration Setup</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <label className="clean-label">Special Requests &amp; Dietary Notes</label>
                  <textarea
                    rows="2"
                    className={`clean-textarea ${fieldErrors.notes ? "border-danger" : ""}`}
                    placeholder="Ground-floor preference, safari breakfast box, dietary notes..."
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
                        <strong>{created.room_type_name}</strong> ({created.nights}{" "}
                        {created.nights === 1 ? "night" : "nights"}).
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
