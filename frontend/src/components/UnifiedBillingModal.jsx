import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Receipt,
  CreditCard,
  Plus,
  Trash2,
  Printer,
  FileDown,
  Mail,
  MessageCircle,
  Share2,
  ExternalLink,
  Copy,
  CheckCircle2,
  AlertCircle,
  History,
  Save,
} from "lucide-react";
import { CONTACT_INFO, getWebsiteUrl } from "../config/contactConfig";
import { useCurrency } from "../context/CurrencyContext";
import {
  summarizeChargesByCategory,
  validatePaymentCollection,
  round2,
} from "../utils/billingCalculator";
import { generateInvoicePdf } from "../utils/invoicePdf";
import { canSharePdfFile } from "../services/hotelService";

const COLLECTION_METHODS = ["Cash", "UPI", "Card", "Bank Transfer"];

const PAYMENT_BADGE = {
  Paid: "bg-success-subtle text-success-emphasis border-success-subtle",
  "Partially Paid": "bg-warning-subtle text-warning-emphasis border-warning-subtle",
  Unpaid: "bg-danger-subtle text-danger border-danger-subtle",
  Refunded: "bg-secondary-subtle text-secondary-emphasis border-secondary-subtle",
};

export default function UnifiedBillingModal({
  booking,
  activeInvoice,
  draftSummary,
  billingDraft,
  setBillingDraft,
  customLineForm,
  setCustomLineForm,
  servicesCatalog = [],
  bookingPayments = [],
  bookingRevisions = [],
  assignedRoomNumber = "",
  isAdmin = false,
  isDirty = false,
  savingInvoice = false,
  recordingPayment = false,
  sendingEmail = false,
  sharingWhatsapp = false,
  deliveryFeedback = null,
  whatsappShare = null,
  onClearDeliveryFeedback,
  onAddLineItem,
  onSaveInvoice,
  onRecordPayment,
  onSendEmail,
  onShareWhatsapp,
  onClose,
}) {
  const { formatPrice } = useCurrency();
  const [sectionTab, setSectionTab] = useState("manage"); // "manage" | "invoice"
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [showRevisions, setShowRevisions] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    payment_method: "UPI",
    payment_type: "Partial",
    transaction_reference: "",
  });
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    if (!booking) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [booking, onClose]);

  const effectiveSummary = activeInvoice && !isDirty ? activeInvoice : draftSummary;
  const effectiveItems = useMemo(
    () => (activeInvoice && !isDirty ? activeInvoice.items || [] : draftSummary?.items || []),
    [activeInvoice, isDirty, draftSummary]
  );

  const categoryTotals = useMemo(
    () => summarizeChargesByCategory(effectiveItems),
    [effectiveItems]
  );

  const grandTotal = round2(
    activeInvoice && !isDirty ? activeInvoice.grand_total : draftSummary?.grandTotal
  );
  const amountReceived = round2(
    activeInvoice && !isDirty ? activeInvoice.amount_received : draftSummary?.amountReceived
  );
  const advancePaid = round2(
    activeInvoice && !isDirty ? activeInvoice.advance_payment : draftSummary?.advancePayment
  );
  const outstandingBalance = round2(Math.max(0, grandTotal - amountReceived));
  const paymentStatus =
    activeInvoice && !isDirty
      ? activeInvoice.payment_status
      : draftSummary?.paymentStatus || "Unpaid";

  const isTaxInvoice = Boolean(
    effectiveSummary?.is_gst_registered ?? draftSummary?.isGstRegistered
  );
  const taxableValue = round2(
    activeInvoice && !isDirty
      ? activeInvoice.total_taxable_value
      : draftSummary?.totalTaxableValue
  );
  const cgstAmount = round2(
    activeInvoice && !isDirty ? activeInvoice.cgst_amount : draftSummary?.cgstAmount
  );
  const sgstAmount = round2(
    activeInvoice && !isDirty ? activeInvoice.sgst_amount : draftSummary?.sgstAmount
  );
  const igstAmount = round2(
    activeInvoice && !isDirty ? activeInvoice.igst_amount : draftSummary?.igstAmount
  );
  const discountAmount = round2(
    activeInvoice && !isDirty ? activeInvoice.discount_amount : draftSummary?.discountAmount
  );
  const supplyType =
    (activeInvoice && !isDirty ? activeInvoice.supply_type : billingDraft.supply_type) ||
    "intra_state";

  useEffect(() => {
    setPaymentError("");
    setPaymentForm((prev) => ({
      ...prev,
      amount: outstandingBalance > 0 ? String(outstandingBalance) : "",
      payment_type:
        amountReceived <= 0 ? "Advance" : outstandingBalance > 0 ? "Final" : "Final",
    }));
  }, [booking?.id, outstandingBalance, amountReceived]);

  if (!booking) return null;

  const isServicesOnly =
    !booking.room_type_id || booking.room_type_name === "Homestay Services Only";
  const deliveryReady = Boolean(activeInvoice?.id && !isDirty);
  const busy = savingInvoice || recordingPayment || sendingEmail || sharingWhatsapp;

  async function handlePaymentSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setPaymentError("");

    const validationErr = validatePaymentCollection({
      amount: paymentForm.amount,
      outstandingBalance,
      paymentMethod: paymentForm.payment_method,
      paymentType: paymentForm.payment_type,
    });
    if (validationErr) {
      setPaymentError(validationErr);
      return;
    }

    const ok = await onRecordPayment({
      bookingId: booking.id,
      amount: round2(paymentForm.amount),
      payment_method: paymentForm.payment_method,
      payment_type: paymentForm.payment_type,
      transaction_reference: paymentForm.transaction_reference.trim(),
    });
    if (ok) {
      setPaymentForm((prev) => ({ ...prev, transaction_reference: "" }));
    }
  }

  async function handleNativePdfShare() {
    if (!deliveryReady) return;
    try {
      const pdf = generateInvoicePdf(activeInvoice);
      if (!canSharePdfFile(pdf.file)) return;
      await navigator.share({
        title: `${CONTACT_INFO.businessName} Invoice ${activeInvoice.invoice_number}`,
        text:
          whatsappShare?.whatsappMessage ||
          `Invoice ${activeInvoice.invoice_number} from ${CONTACT_INFO.businessName}`,
        files: [pdf.file],
      });
    } catch {
      // User dismissed native share or browser blocked post-async gesture
    }
  }

  async function handleCopyWhatsappMessage() {
    if (!whatsappShare?.whatsappMessage || !navigator?.clipboard) return;
    await navigator.clipboard.writeText(whatsappShare.whatsappMessage);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2500);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-surface"
        style={{ maxWidth: "1060px" }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="unified-billing-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Reservation & Invoice Header */}
        <div
          className="p-3 px-4 border-bottom bg-linen d-flex flex-wrap justify-content-between align-items-start gap-2 no-print"
          style={{ borderColor: "var(--line)" }}
        >
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <span className="x-small fw-bold text-uppercase tracking-wide text-accent">
                {activeInvoice
                  ? `Invoice ${activeInvoice.invoice_number} (Rev ${activeInvoice.revision_number || 1})`
                  : "Draft Billing Summary (Save to Issue Invoice)"}
              </span>
              <span className={`badge border fw-normal ${PAYMENT_BADGE[paymentStatus] || "bg-light text-dark"}`}>
                {paymentStatus}
              </span>
              {isDirty && activeInvoice && (
                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle fw-normal">
                  Unsaved Changes
                </span>
              )}
            </div>
            <h3 id="unified-billing-title" className="font-serif fs-4 text-ink mb-1">
              {booking.guest_name} · {booking.reference}
            </h3>
            <div className="x-small text-secondary-stone d-flex flex-wrap gap-3">
              <span>Phone: {booking.phone}</span>
              <span>Email: {booking.email}</span>
              <span>
                {booking.room_type_name}
                {assignedRoomNumber ? ` (Room ${assignedRoomNumber})` : ""}
              </span>
              <span>
                {isServicesOnly
                  ? `Visit: ${booking.check_in}`
                  : `${booking.check_in} → ${booking.check_out} (${booking.nights}n · ${
                      Number(billingDraft.adults || booking.guests || 1) +
                      Number(billingDraft.children || 0)
                    } guests)`}
              </span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <div className="btn-group btn-group-sm" role="tablist" aria-label="Billing sections">
              <button
                type="button"
                role="tab"
                aria-selected={sectionTab === "manage"}
                className={`btn ${sectionTab === "manage" ? "btn-dark" : "btn-outline-secondary"}`}
                onClick={() => setSectionTab("manage")}
              >
                Charges &amp; Payments
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sectionTab === "invoice"}
                className={`btn ${sectionTab === "invoice" ? "btn-dark" : "btn-outline-secondary"}`}
                onClick={() => setSectionTab("invoice")}
              >
                Invoice Preview &amp; Send
              </button>
            </div>
            <button
              type="button"
              className="modal-close-btn position-static"
              onClick={onClose}
              aria-label="Close unified billing modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Delivery Status Feedback Banner */}
        {deliveryFeedback?.message && (
          <div
            role="status"
            className={`px-4 py-2 border-bottom d-flex justify-content-between align-items-start gap-2 small no-print ${
              deliveryFeedback.type === "error"
                ? "bg-danger-subtle text-danger-emphasis"
                : deliveryFeedback.type === "success"
                ? "bg-success-subtle text-success-emphasis"
                : "bg-light text-ink"
            }`}
            style={{ borderColor: "var(--line)" }}
          >
            <div className="d-flex align-items-start gap-2">
              {deliveryFeedback.type === "error" ? (
                <AlertCircle size={15} className="mt-1 flex-shrink-0" />
              ) : (
                <CheckCircle2 size={15} className="mt-1 flex-shrink-0" />
              )}
              <div>
                <div className="fw-medium">{deliveryFeedback.message}</div>
                {deliveryFeedback.detail && (
                  <div className="x-small opacity-75">{deliveryFeedback.detail}</div>
                )}
              </div>
            </div>
            {onClearDeliveryFeedback && (
              <button
                type="button"
                className="btn btn-sm p-0 border-0 bg-transparent text-reset"
                onClick={onClearDeliveryFeedback}
                aria-label="Dismiss billing alert"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* TAB 1: CHARGES, GST SUMMARY & PAYMENT MANAGEMENT */}
        {sectionTab === "manage" && (
          <div className="p-4 no-print">
            <div className="row g-4">
              {/* Left Column: Breakdown + Charges + Discounts */}
              <div className="col-lg-7 d-flex flex-column gap-3">
                {/* Summary Financial Breakdown */}
                <div className="p-3 rounded border bg-white" style={{ borderColor: "var(--line)" }}>
                  <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                    Itemized Charges &amp; Tax-Inclusive Summary
                  </div>
                  <div className="row g-2 small">
                    <div className="col-6 d-flex justify-content-between border-bottom pb-1">
                      <span className="text-secondary-stone">Room Charges:</span>
                      <span>{formatPrice(categoryTotals.roomCharges)}</span>
                    </div>
                    <div className="col-6 d-flex justify-content-between border-bottom pb-1">
                      <span className="text-secondary-stone">Food &amp; Beverage:</span>
                      <span>{formatPrice(categoryTotals.foodCharges)}</span>
                    </div>
                    <div className="col-6 d-flex justify-content-between border-bottom pb-1">
                      <span className="text-secondary-stone">Swimming Pool:</span>
                      <span>{formatPrice(categoryTotals.poolCharges)}</span>
                    </div>
                    <div className="col-6 d-flex justify-content-between border-bottom pb-1">
                      <span className="text-secondary-stone">Additional Services:</span>
                      <span>{formatPrice(categoryTotals.additionalServiceCharges)}</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 d-flex flex-column gap-1 small">
                    {discountAmount > 0 && (
                      <div className="d-flex justify-content-between text-danger">
                        <span>Discount Applied:</span>
                        <span>- {formatPrice(discountAmount)}</span>
                      </div>
                    )}
                    {isTaxInvoice ? (
                      <>
                        <div className="d-flex justify-content-between text-secondary-stone">
                          <span>Taxable Value (Reverse-Calculated):</span>
                          <span>{formatPrice(taxableValue)}</span>
                        </div>
                        {supplyType === "inter_state" ? (
                          <div className="d-flex justify-content-between text-secondary-stone">
                            <span>IGST (Included in Tariff):</span>
                            <span>{formatPrice(igstAmount)}</span>
                          </div>
                        ) : (
                          <div className="d-flex justify-content-between text-secondary-stone">
                            <span>CGST + SGST (Included in Tariff):</span>
                            <span>
                              {formatPrice(cgstAmount)} + {formatPrice(sgstAmount)}
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="x-small text-muted-stone">
                        Non-GST Billing Mode: No GST collected or added. All displayed prices are final inclusive amounts.
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-top d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                      <div className="x-small text-muted-stone">Grand Total (Inclusive)</div>
                      <div className="font-serif fs-4 fw-bold text-ink">{formatPrice(grandTotal)}</div>
                    </div>
                    <div className="text-end">
                      <div className="x-small text-success-emphasis">
                        Advance: {formatPrice(advancePaid)} · Total Received: {formatPrice(amountReceived)}
                      </div>
                      <div className="fw-bold text-danger">
                        Outstanding Balance: {formatPrice(outstandingBalance)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Guest Details, Discount & Adjustment Reason */}
                <div className="p-3 rounded border bg-linen" style={{ borderColor: "var(--line)" }}>
                  <div className="row g-2 mb-3">
                    <div className="col-6 col-md-2">
                      <label htmlFor="ub-adults" className="clean-label">Adults</label>
                      <input
                        id="ub-adults"
                        type="number"
                        min="1"
                        className="clean-input"
                        value={billingDraft.adults}
                        onChange={(e) => setBillingDraft((p) => ({ ...p, adults: e.target.value }))}
                      />
                    </div>
                    <div className="col-6 col-md-2">
                      <label htmlFor="ub-children" className="clean-label">Children</label>
                      <input
                        id="ub-children"
                        type="number"
                        min="0"
                        className="clean-input"
                        value={billingDraft.children}
                        onChange={(e) => setBillingDraft((p) => ({ ...p, children: e.target.value }))}
                      />
                    </div>
                    <div className="col-md-4">
                      <label htmlFor="ub-address" className="clean-label">Billing Address</label>
                      <input
                        id="ub-address"
                        type="text"
                        className="clean-input"
                        placeholder="City / State"
                        value={billingDraft.billing_address}
                        onChange={(e) =>
                          setBillingDraft((p) => ({ ...p, billing_address: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-6 col-md-2">
                      <label htmlFor="ub-discount" className="clean-label">Discount (₹)</label>
                      <input
                        id="ub-discount"
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={!isAdmin && Number(billingDraft.discount_amount) > 0 && Boolean(activeInvoice)}
                        className="clean-input"
                        value={billingDraft.discount_amount}
                        onChange={(e) =>
                          setBillingDraft((p) => ({ ...p, discount_amount: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-6 col-md-2">
                      <label htmlFor="ub-supply" className="clean-label">Supply</label>
                      <select
                        id="ub-supply"
                        className="clean-select"
                        value={billingDraft.supply_type}
                        onChange={(e) =>
                          setBillingDraft((p) => ({ ...p, supply_type: e.target.value }))
                        }
                      >
                        <option value="intra_state">Intra-State</option>
                        <option value="inter_state">Inter-State</option>
                      </select>
                    </div>
                  </div>

                  {/* Add Additional Charges */}
                  <div className="x-small fw-semibold text-uppercase tracking-wide text-accent mb-2">
                    Add Additional Charges (Inclusive of Applicable Taxes)
                  </div>
                  <div className="row g-2 align-items-end">
                    <div className="col-md-3">
                      <label htmlFor="ub-preset" className="clean-label">Preset</label>
                      <select
                        id="ub-preset"
                        className="clean-select x-small"
                        value={customLineForm.service_id}
                        onChange={(e) => {
                          const sid = e.target.value;
                          const found = servicesCatalog.find((s) => s.id === sid);
                          if (found) {
                            setCustomLineForm((p) => ({
                              ...p,
                              service_id: found.id,
                              item_type: "service",
                              description: found.name,
                              unit_rate_inclusive: String(found.price),
                              gst_rate: Number(found.gst_rate ?? 18),
                              tax_treatment: found.tax_treatment || "taxable",
                            }));
                          } else if (sid === "__meal__") {
                            setCustomLineForm((p) => ({
                              ...p,
                              service_id: "",
                              item_type: "meal",
                              description: "Home-Style Meals",
                              unit_rate_inclusive: "350",
                              gst_rate: 5,
                              tax_treatment: "taxable",
                            }));
                          } else if (sid === "__extrabed__") {
                            setCustomLineForm((p) => ({
                              ...p,
                              service_id: "",
                              item_type: "extra_bed",
                              description: "Extra Mattress / Bed",
                              unit_rate_inclusive: "500",
                              gst_rate: 5,
                              tax_treatment: "taxable",
                            }));
                          } else {
                            setCustomLineForm((p) => ({ ...p, service_id: "" }));
                          }
                        }}
                      >
                        <option value="">-- Custom Item --</option>
                        {servicesCatalog.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} (₹{s.price})
                          </option>
                        ))}
                        <option value="__meal__">Home-Style Meals</option>
                        <option value="__extrabed__">Extra Bed</option>
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label htmlFor="ub-desc" className="clean-label">Description</label>
                      <input
                        id="ub-desc"
                        type="text"
                        className="clean-input x-small"
                        placeholder="Food / Pool / Extra Bed"
                        value={customLineForm.description}
                        onChange={(e) =>
                          setCustomLineForm((p) => ({ ...p, description: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label htmlFor="ub-qty" className="clean-label">Qty</label>
                      <input
                        id="ub-qty"
                        type="number"
                        min="1"
                        className="clean-input x-small"
                        value={customLineForm.quantity}
                        onChange={(e) =>
                          setCustomLineForm((p) => ({ ...p, quantity: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label htmlFor="ub-rate" className="clean-label">Rate (Incl.)</label>
                      <input
                        id="ub-rate"
                        type="number"
                        min="0"
                        className="clean-input x-small"
                        value={customLineForm.unit_rate_inclusive}
                        onChange={(e) =>
                          setCustomLineForm((p) => ({ ...p, unit_rate_inclusive: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-dark w-100"
                        onClick={onAddLineItem}
                      >
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  </div>

                  {billingDraft.extraItems.length > 0 && (
                    <div className="mt-2 pt-2 border-top d-flex flex-column gap-1" style={{ borderColor: "var(--line)" }}>
                      {billingDraft.extraItems.map((ex) => (
                        <div key={ex.uid} className="d-flex justify-content-between align-items-center x-small">
                          <span>
                            {ex.description} × {ex.quantity} @ {formatPrice(ex.unit_rate_inclusive)}
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-danger p-0"
                            aria-label={`Remove ${ex.description}`}
                            onClick={() =>
                              setBillingDraft((p) => ({
                                ...p,
                                extraItems: p.extraItems.filter((item) => item.uid !== ex.uid),
                              }))
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeInvoice && (
                    <div className="mt-2">
                      <label htmlFor="ub-adj-reason" className="clean-label">
                        Adjustment Reason (Recorded in Audit History when revising)
                      </label>
                      <input
                        id="ub-adj-reason"
                        type="text"
                        className="clean-input x-small"
                        placeholder="e.g. Added evening meals / applied family discount"
                        value={billingDraft.adjustment_reason || ""}
                        onChange={(e) =>
                          setBillingDraft((p) => ({ ...p, adjustment_reason: e.target.value }))
                        }
                      />
                    </div>
                  )}

                  <div className="mt-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <span className="x-small text-muted-stone">
                      {activeInvoice
                        ? `Authoritative invoice ${activeInvoice.invoice_number} is active (updates preserve audit history).`
                        : "Save to assign an official invoice number and enable email/WhatsApp delivery."}
                    </span>
                    <button
                      type="button"
                      disabled={busy || (Boolean(activeInvoice) && !isDirty)}
                      className="btn-espresso py-2 px-3"
                      onClick={onSaveInvoice}
                    >
                      <Save size={14} />{" "}
                      {savingInvoice
                        ? "Saving Invoice..."
                        : activeInvoice
                        ? isDirty
                          ? "Save Revised Invoice"
                          : "Invoice Up to Date ✓"
                        : "Issue Authoritative Invoice"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Payment Collection, History & Quick Delivery */}
              <div className="col-lg-5 d-flex flex-column gap-3">
                {/* Record Payment Card */}
                <div className="p-3 rounded border bg-white" style={{ borderColor: "var(--line)" }}>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="x-small fw-bold text-uppercase tracking-wide text-accent d-inline-flex align-items-center gap-1">
                      <CreditCard size={13} /> Record Payment
                    </span>
                    <span className="x-small text-danger fw-semibold">
                      Due: {formatPrice(outstandingBalance)}
                    </span>
                  </div>

                  {outstandingBalance <= 0 ? (
                    <div className="p-2 rounded bg-success-subtle text-success-emphasis x-small">
                      Fully settled. No outstanding balance remains on this reservation.
                    </div>
                  ) : (
                    <form onSubmit={handlePaymentSubmit} className="d-flex flex-column gap-2">
                      <div className="row g-2">
                        <div className="col-7">
                          <label htmlFor="ub-pay-amt" className="clean-label">Amount (₹)</label>
                          <input
                            id="ub-pay-amt"
                            type="number"
                            step="0.01"
                            min="1"
                            max={outstandingBalance}
                            required
                            disabled={busy}
                            className="clean-input"
                            value={paymentForm.amount}
                            onChange={(e) => {
                              setPaymentError("");
                              setPaymentForm((p) => ({ ...p, amount: e.target.value }));
                            }}
                          />
                        </div>
                        <div className="col-5 d-flex align-items-end gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary w-100 x-small"
                            onClick={() =>
                              setPaymentForm((p) => ({
                                ...p,
                                amount: String(round2(outstandingBalance / 2)),
                                payment_type: "Advance",
                              }))
                            }
                          >
                            50%
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-dark w-100 x-small"
                            onClick={() =>
                              setPaymentForm((p) => ({
                                ...p,
                                amount: String(outstandingBalance),
                                payment_type: "Final",
                              }))
                            }
                          >
                            Full
                          </button>
                        </div>
                      </div>

                      <div className="row g-2">
                        <div className="col-6">
                          <label htmlFor="ub-pay-method" className="clean-label">Method</label>
                          <select
                            id="ub-pay-method"
                            disabled={busy}
                            className="clean-select"
                            value={paymentForm.payment_method}
                            onChange={(e) =>
                              setPaymentForm((p) => ({ ...p, payment_method: e.target.value }))
                            }
                          >
                            {COLLECTION_METHODS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-6">
                          <label htmlFor="ub-pay-type" className="clean-label">Type</label>
                          <select
                            id="ub-pay-type"
                            disabled={busy}
                            className="clean-select"
                            value={paymentForm.payment_type}
                            onChange={(e) =>
                              setPaymentForm((p) => ({ ...p, payment_type: e.target.value }))
                            }
                          >
                            <option value="Advance">Advance</option>
                            <option value="Partial">Partial</option>
                            <option value="Final">Final</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="ub-pay-ref" className="clean-label">
                          Transaction Reference / UTR (Optional)
                        </label>
                        <input
                          id="ub-pay-ref"
                          type="text"
                          disabled={busy}
                          className="clean-input"
                          placeholder="UPI ref, card last 4, bank UTR..."
                          value={paymentForm.transaction_reference}
                          onChange={(e) =>
                            setPaymentForm((p) => ({ ...p, transaction_reference: e.target.value }))
                          }
                        />
                      </div>

                      {paymentError && (
                        <div className="p-2 rounded bg-danger-subtle text-danger x-small">
                          {paymentError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-espresso w-100 justify-content-center py-2"
                      >
                        {recordingPayment ? "Recording Payment..." : "Record Verified Payment"}
                      </button>
                    </form>
                  )}
                </div>

                {/* Payment History Card */}
                <div className="p-3 rounded border bg-white" style={{ borderColor: "var(--line)" }}>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="x-small fw-bold text-uppercase tracking-wide text-accent">
                      Payment History ({bookingPayments.length})
                    </span>
                    {bookingRevisions.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 x-small text-accent text-decoration-none"
                        onClick={() => setShowRevisions((v) => !v)}
                      >
                        <History size={12} /> {showRevisions ? "Hide Audit" : `Audit (${bookingRevisions.length})`}
                      </button>
                    )}
                  </div>

                  {bookingPayments.length === 0 ? (
                    <div className="x-small text-muted-stone">No payments logged for this stay yet.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2" style={{ maxHeight: "170px", overflowY: "auto" }}>
                      {bookingPayments.map((p) => (
                        <div
                          key={p.id}
                          className="d-flex justify-content-between align-items-center pb-2 border-bottom x-small"
                          style={{ borderColor: "var(--line)" }}
                        >
                          <div>
                            <div className="fw-semibold text-ink">
                              {formatPrice(p.amount)} · {p.payment_method} ({p.payment_type || "Payment"})
                            </div>
                            <div className="text-muted-stone">
                              {new Date(p.created_at).toLocaleString("en-IN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                              {p.transaction_reference ? ` · Ref: ${p.transaction_reference}` : ""}
                            </div>
                          </div>
                          <span className="badge bg-success-subtle text-success-emphasis border border-success-subtle fw-normal">
                            {p.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {showRevisions && bookingRevisions.length > 0 && (
                    <div className="mt-2 pt-2 border-top x-small text-secondary-stone" style={{ borderColor: "var(--line)" }}>
                      <div className="fw-semibold text-ink mb-1">Invoice &amp; Receipt Revisions</div>
                      <div className="d-flex flex-column gap-1" style={{ maxHeight: "130px", overflowY: "auto" }}>
                        {bookingRevisions.map((rev) => (
                          <div key={rev.id}>
                            <strong>Rev {rev.revision_number}</strong> ({rev.event_type}): {rev.reason} ·{" "}
                            {new Date(rev.created_at).toLocaleString("en-IN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Jump to Invoice Delivery */}
                <div className="p-3 rounded border bg-linen d-flex justify-content-between align-items-center gap-2" style={{ borderColor: "var(--line)" }}>
                  <div className="x-small text-secondary-stone">
                    {deliveryReady
                      ? `Invoice ${activeInvoice.invoice_number} ready for PDF, Print, Email & WhatsApp.`
                      : "Save changes on the left to issue or refresh your authoritative invoice before sending."}
                  </div>
                  <button
                    type="button"
                    className="btn-espresso py-1 px-3 text-nowrap"
                    onClick={() => setSectionTab("invoice")}
                  >
                    <Receipt size={13} /> Open Invoice
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CENTRALIZED INVOICE ACTIONS & A4 OLIVE-GREEN PREVIEW */}
        {sectionTab === "invoice" && (
          <div>
            {/* Centralized Invoice Action Bar */}
            <div
              className="p-3 px-4 border-bottom bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 no-print"
              style={{ borderColor: "var(--line)" }}
            >
              <div className="x-small text-secondary-stone">
                {deliveryReady ? (
                  <>
                    Using authoritative invoice <strong>{activeInvoice.invoice_number}</strong> (Rev{" "}
                    {activeInvoice.revision_number || 1})
                  </>
                ) : (
                  <span className="text-warning-emphasis fw-semibold">
                    {activeInvoice
                      ? "Save revised charges in 'Charges & Payments' before emailing or sharing so the guest receives updated figures."
                      : "Issue the authoritative invoice in 'Charges & Payments' first (or click Save below) to assign an official invoice number."}
                  </span>
                )}
              </div>

              <div className="d-flex flex-wrap gap-2">
                {!deliveryReady && (
                  <button
                    type="button"
                    disabled={busy}
                    className="btn-espresso py-1 px-3"
                    onClick={onSaveInvoice}
                  >
                    <Save size={13} /> {savingInvoice ? "Saving..." : "Save & Lock Invoice"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!deliveryReady || busy}
                  className="btn-espresso py-1 px-3"
                  onClick={() => generateInvoicePdf(activeInvoice).download()}
                >
                  <FileDown size={13} /> Download PDF
                </button>
                <button
                  type="button"
                  disabled={!deliveryReady || busy}
                  className="btn-stone-outline py-1 px-3"
                  onClick={() => window.print()}
                >
                  <Printer size={13} /> Print Invoice
                </button>
                <button
                  type="button"
                  disabled={!deliveryReady || busy}
                  className="btn-stone-outline py-1 px-3"
                  onClick={() => onSendEmail(activeInvoice)}
                >
                  <Mail size={13} /> {sendingEmail ? "Sending Email..." : "Email Invoice"}
                </button>
                <button
                  type="button"
                  disabled={!deliveryReady || busy}
                  className="btn-whatsapp-subtle py-1 px-3"
                  onClick={() => onShareWhatsapp(activeInvoice)}
                >
                  <MessageCircle size={13} /> {sharingWhatsapp ? "Preparing PDF..." : "Share Invoice on WhatsApp"}
                </button>
              </div>
            </div>

            {/* WhatsApp File / Signed URL Fallback Tray */}
            {whatsappShare && whatsappShare.invoiceNumber === activeInvoice?.invoice_number && (
              <div className="px-4 py-3 border-bottom bg-linen small no-print" style={{ borderColor: "var(--line)" }}>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <span className="fw-semibold text-ink">
                    WhatsApp Share Ready for +{whatsappShare.normalizedPhone}
                  </span>
                  {whatsappShare.cloudDelivery?.sent && (
                    <span className="badge bg-success-subtle text-success-emphasis border border-success-subtle">
                      PDF Sent via Business API · ID: {whatsappShare.cloudDelivery.messageId || "OK"}
                    </span>
                  )}
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {whatsappShare.canNativeShare && (
                    <button
                      type="button"
                      className="btn btn-sm btn-success d-inline-flex align-items-center gap-1"
                      onClick={handleNativePdfShare}
                    >
                      <Share2 size={13} /> Share Actual PDF (Choose WhatsApp)
                    </button>
                  )}
                  <a
                    href={whatsappShare.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1"
                  >
                    <ExternalLink size={13} /> Open WhatsApp with Expiring PDF Link
                  </a>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                    onClick={() => generateInvoicePdf(activeInvoice).download()}
                  >
                    <FileDown size={13} /> Download PDF (Desktop Attach)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                    onClick={handleCopyWhatsappMessage}
                  >
                    <Copy size={13} /> {copiedMsg ? "Copied!" : "Copy Message"}
                  </button>
                </div>
              </div>
            )}

            {/* Exact Same Printable A4 Olive-Green, Ivory & White Invoice Sheet */}
            {(() => {
              const sheet = deliveryReady
                ? activeInvoice
                : {
                    invoice_number: activeInvoice?.invoice_number || "DRAFT-PREVIEW",
                    booking_id: booking.id,
                    booking_reference: booking.reference,
                    guest_name: booking.guest_name,
                    guest_email: booking.email,
                    guest_phone: booking.phone,
                    billing_address: billingDraft.billing_address,
                    adults: billingDraft.adults,
                    children: billingDraft.children,
                    room_type_name: booking.room_type_name,
                    assigned_room_number: assignedRoomNumber,
                    check_in: booking.check_in,
                    check_out: booking.check_out,
                    nights: booking.nights,
                    booking_status: booking.status,
                    document_type: isTaxInvoice ? "TAX_INVOICE" : "BILLING_RECEIPT",
                    is_gst_registered: isTaxInvoice,
                    gstin_snapshot: draftSummary?.gstinSnapshot || "",
                    supply_type: supplyType,
                    gross_inclusive_total: draftSummary?.grossInclusiveTotal || 0,
                    discount_amount: discountAmount,
                    total_taxable_value: taxableValue,
                    cgst_amount: cgstAmount,
                    sgst_amount: sgstAmount,
                    igst_amount: igstAmount,
                    grand_total: grandTotal,
                    advance_payment: advancePaid,
                    amount_received: amountReceived,
                    outstanding_balance: outstandingBalance,
                    payment_method: effectiveSummary?.payment_method || effectiveSummary?.paymentMethod || "Pay on Arrival",
                    payment_reference: effectiveSummary?.payment_reference || effectiveSummary?.paymentReference || "",
                    payment_status: paymentStatus,
                    issued_at: activeInvoice?.issued_at || new Date().toISOString(),
                    items: effectiveItems,
                  };

              const sheetTax = Boolean(
                sheet.is_gst_registered && sheet.gstin_snapshot && sheet.document_type === "TAX_INVOICE"
              );

              return (
                <div id="printable-voucher" className="p-4 p-md-5" style={{ backgroundColor: "#fbf9f3" }}>
                  <div
                    className="p-4 rounded-top text-white d-flex flex-wrap justify-content-between align-items-start gap-3"
                    style={{ backgroundColor: "#1f3327", borderBottom: "3px solid #b68c43" }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 font-serif"
                        style={{
                          width: "46px",
                          height: "46px",
                          backgroundColor: "#344a3b",
                          border: "1.5px solid #b68c43",
                          color: "#fbf9f3",
                          fontSize: "1.45rem",
                        }}
                      >
                        M
                      </div>
                      <div>
                        <h2 className="font-serif fs-4 mb-0 text-white">{CONTACT_INFO.businessName}</h2>
                        <div className="x-small" style={{ color: "#e0c690" }}>
                          {CONTACT_INFO.location}
                        </div>
                        <div className="x-small text-white opacity-75">
                          {CONTACT_INFO.email} · {CONTACT_INFO.whatsappDisplay} ·{" "}
                          {getWebsiteUrl().replace(/^https?:\/\//, "")}
                        </div>
                        {sheetTax && (
                          <div className="x-small fw-semibold mt-1" style={{ color: "#e0c690" }}>
                            GSTIN: {sheet.gstin_snapshot}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-md-end">
                      <div className="x-small fw-bold tracking-wide text-uppercase" style={{ color: "#e0c690" }}>
                        {sheetTax ? "Tax Invoice" : "Billing Receipt"}
                      </div>
                      <div className="font-serif fs-5 fw-bold text-white">{sheet.invoice_number}</div>
                      <div className="x-small text-white opacity-75">
                        Date:{" "}
                        {new Date(sheet.issued_at || Date.now()).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </div>
                      <div className="x-small text-white opacity-75">
                        Ref: {sheet.booking_reference || `#${sheet.booking_id}`}
                      </div>
                    </div>
                  </div>

                  {/* Guest & Stay Cards */}
                  <div className="row g-3 my-3">
                    <div className="col-md-6">
                      <div className="p-3 rounded border bg-white h-100" style={{ borderColor: "#cbd4cd" }}>
                        <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                          Guest Information
                        </div>
                        <div className="fw-semibold text-ink">{sheet.guest_name}</div>
                        <div className="x-small text-secondary-stone">Phone: {sheet.guest_phone}</div>
                        <div className="x-small text-secondary-stone">Email: {sheet.guest_email}</div>
                        <div className="x-small text-secondary-stone">
                          Guests: {sheet.adults || 1} Adult(s)
                          {Number(sheet.children) > 0 ? `, ${sheet.children} Child(ren)` : ""}
                        </div>
                        {sheet.billing_address && (
                          <div className="x-small text-muted-stone mt-1">Address: {sheet.billing_address}</div>
                        )}
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="p-3 rounded border bg-white h-100" style={{ borderColor: "#cbd4cd" }}>
                        <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                          Stay Information
                        </div>
                        <div className="fw-semibold text-ink">{sheet.room_type_name || "Homestay Services Only"}</div>
                        <div className="x-small text-secondary-stone">
                          Assigned Room:{" "}
                          {isServicesOnly ? "Services Only" : sheet.assigned_room_number || "Pending Assignment"}
                        </div>
                        <div className="x-small text-secondary-stone">
                          {isServicesOnly
                            ? `Visit / Event Date: ${sheet.check_in}`
                            : `Check-In: ${sheet.check_in} (${CONTACT_INFO.checkInTime})`}
                        </div>
                        {!isServicesOnly && (
                          <div className="x-small text-secondary-stone">
                            Check-Out: {sheet.check_out} ({CONTACT_INFO.checkOutTime}) · {sheet.nights} Night(s)
                          </div>
                        )}
                        <div className="x-small text-muted-stone mt-1">Status: {sheet.booking_status}</div>
                      </div>
                    </div>
                  </div>

                  {/* Itemized Table */}
                  <div className="table-responsive mb-3">
                    <table className="table table-bordered align-middle mb-0 bg-white small">
                      <thead style={{ backgroundColor: "#344a3b", color: "#fbf9f3" }}>
                        <tr>
                          <th style={{ backgroundColor: "#344a3b", color: "#fbf9f3" }}>S.No.</th>
                          <th style={{ backgroundColor: "#344a3b", color: "#fbf9f3" }}>Description</th>
                          <th className="text-center" style={{ backgroundColor: "#344a3b", color: "#fbf9f3" }}>
                            Qty / Nights
                          </th>
                          <th className="text-end" style={{ backgroundColor: "#344a3b", color: "#fbf9f3" }}>
                            Rate (Incl.)
                          </th>
                          <th className="text-end" style={{ backgroundColor: "#344a3b", color: "#fbf9f3" }}>
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {(sheet.items || []).map((item, i) => {
                          const rateIncl = Number(item.unitRateInclusive ?? item.unit_rate_inclusive ?? 0);
                          const totalAmt = Number(item.totalAmount ?? item.total_amount ?? 0);
                          const gstRate = Number(item.gstRate ?? item.gst_rate ?? 0);
                          const treatment = item.taxTreatment ?? item.tax_treatment ?? "taxable";
                          return (
                            <tr key={item.id || i}>
                              <td>{item.serialNo ?? item.serial_no ?? i + 1}</td>
                              <td>
                                <div className="fw-medium text-ink">{item.description}</div>
                                {sheetTax && (
                                  <div className="x-small text-muted-stone">
                                    {treatment === "taxable" && gstRate > 0
                                      ? `Incl. ${gstRate}% GST · Taxable: ${formatPrice(
                                          item.taxableValue ?? item.taxable_value ?? totalAmt
                                        )}`
                                      : treatment === "exempt"
                                      ? "GST Exempt"
                                      : "Non-Taxable"}
                                  </div>
                                )}
                              </td>
                              <td className="text-center">{item.quantity}</td>
                              <td className="text-end">{formatPrice(rateIncl)}</td>
                              <td className="text-end fw-semibold">{formatPrice(totalAmt)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Payment & Tax Summary */}
                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="p-3 rounded border bg-white h-100 small" style={{ borderColor: "#cbd4cd" }}>
                        <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                          Payment Summary
                        </div>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">Payment Status:</span>
                          <strong>{sheet.payment_status}</strong>
                        </div>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">Method:</span>
                          <span>{sheet.payment_method || "Pay on Arrival"}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">Reference:</span>
                          <span>{sheet.payment_reference || "—"}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">Advance Paid:</span>
                          <span>{formatPrice(sheet.advance_payment)}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">Amount Received:</span>
                          <span>{formatPrice(sheet.amount_received)}</span>
                        </div>
                        <div className="d-flex justify-content-between pt-2 border-top fw-bold text-accent">
                          <span>Outstanding Balance:</span>
                          <span>{formatPrice(sheet.outstanding_balance)}</span>
                        </div>
                        <div className="x-small text-muted-stone mt-2">
                          {sheetTax
                            ? "GST is extracted from GST-inclusive tariff rates; no additional tax is charged."
                            : "Non-GST Billing Receipt. All displayed prices are inclusive of applicable charges."}
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="p-3 rounded border bg-white h-100 small" style={{ borderColor: "#cbd4cd" }}>
                        <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                          {sheetTax ? "Tax & Grand Total" : "Billing Totals"}
                        </div>
                        {Number(sheet.discount_amount) > 0 && (
                          <>
                            <div className="d-flex justify-content-between mb-1 text-secondary-stone">
                              <span>Gross Amount (Inclusive):</span>
                              <span>{formatPrice(sheet.gross_inclusive_total)}</span>
                            </div>
                            <div className="d-flex justify-content-between mb-1 text-danger">
                              <span>Discount:</span>
                              <span>- {formatPrice(sheet.discount_amount)}</span>
                            </div>
                          </>
                        )}
                        {sheetTax ? (
                          <>
                            <div className="d-flex justify-content-between mb-1">
                              <span className="text-secondary-stone">Total Taxable Value:</span>
                              <span>{formatPrice(sheet.total_taxable_value)}</span>
                            </div>
                            {sheet.supply_type === "inter_state" ? (
                              <div className="d-flex justify-content-between mb-1">
                                <span className="text-secondary-stone">IGST (Extracted):</span>
                                <span>{formatPrice(sheet.igst_amount)}</span>
                              </div>
                            ) : (
                              <>
                                <div className="d-flex justify-content-between mb-1">
                                  <span className="text-secondary-stone">CGST (Extracted):</span>
                                  <span>{formatPrice(sheet.cgst_amount)}</span>
                                </div>
                                <div className="d-flex justify-content-between mb-1">
                                  <span className="text-secondary-stone">SGST (Extracted):</span>
                                  <span>{formatPrice(sheet.sgst_amount)}</span>
                                </div>
                              </>
                            )}
                          </>
                        ) : (
                          <div className="d-flex justify-content-between mb-1">
                            <span className="text-secondary-stone">Subtotal (Inclusive):</span>
                            <span>{formatPrice(sheet.grand_total)}</span>
                          </div>
                        )}
                        <div
                          className="d-flex justify-content-between p-2 rounded text-white fw-bold my-2"
                          style={{ backgroundColor: "#344a3b" }}
                        >
                          <span>Grand Total</span>
                          <span>{formatPrice(sheet.grand_total)}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-1 text-secondary-stone">
                          <span>Less Amount Received:</span>
                          <span>- {formatPrice(sheet.amount_received)}</span>
                        </div>
                        <div className="d-flex justify-content-between fw-bold text-ink">
                          <span>Balance Due:</span>
                          <span>{formatPrice(sheet.outstanding_balance)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    className="d-flex justify-content-between align-items-end pt-4 mt-3 border-top"
                    style={{ borderColor: "#cbd4cd" }}
                  >
                    <div className="x-small text-muted-stone">
                      Thank you for choosing {CONTACT_INFO.businessName}.<br />
                      WhatsApp: {CONTACT_INFO.whatsappDisplay} · Email: {CONTACT_INFO.email}
                    </div>
                    <div className="text-center" style={{ minWidth: "180px" }}>
                      <div className="border-top pt-1 x-small fw-semibold text-ink" style={{ borderColor: "#344a3b" }}>
                        Authorized Signatory
                      </div>
                      <div className="x-small text-muted-stone">{CONTACT_INFO.businessName}</div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
