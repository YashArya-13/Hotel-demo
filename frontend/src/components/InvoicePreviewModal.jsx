import React, { useEffect, useState } from "react";
import {
  X,
  Printer,
  FileDown,
  Mail,
  MessageCircle,
  Share2,
  Copy,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { CONTACT_INFO, getWebsiteUrl } from "../config/contactConfig";
import { generateInvoicePdf } from "../utils/invoicePdf";
import { canSharePdfFile } from "../services/hotelService";
import { useCurrency } from "../context/CurrencyContext";

export default function InvoicePreviewModal({
  invoice,
  onClose,
  onSendEmail,
  onShareWhatsapp,
  sendingEmail = false,
  sharingWhatsapp = false,
  deliveryFeedback = null,
  whatsappShare = null,
  onClearDeliveryFeedback,
}) {
  const { formatPrice } = useCurrency();
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [invoice, onClose]);

  if (!invoice) return null;

  const isTaxInvoice = Boolean(
    invoice.is_gst_registered && invoice.gstin_snapshot && invoice.document_type === "TAX_INVOICE"
  );
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const isServicesOnly = !invoice.room_type_name || invoice.room_type_name === "Homestay Services Only";
  const busy = sendingEmail || sharingWhatsapp || downloadingPdf;

  function handleDownloadPdf() {
    if (busy) return;
    setDownloadingPdf(true);
    try {
      generateInvoicePdf(invoice).download();
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleNativePdfShare() {
    try {
      const pdf = generateInvoicePdf(invoice);
      if (!canSharePdfFile(pdf.file)) return;
      await navigator.share({
        title: `${CONTACT_INFO.businessName} Invoice ${invoice.invoice_number}`,
        text: whatsappShare?.whatsappMessage || `Invoice ${invoice.invoice_number} from ${CONTACT_INFO.businessName}`,
        files: [pdf.file],
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        // User can still use signed WhatsApp link or Download PDF
      }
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
        style={{ maxWidth: "860px" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-preview-title"
      >
        {/* Top Action Bar */}
        <div
          className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 px-4 border-bottom bg-linen no-print"
          style={{ borderColor: "var(--line)" }}
        >
          <span id="invoice-preview-title" className="x-small fw-semibold text-uppercase tracking-wide text-accent">
            {isTaxInvoice ? "Tax Invoice" : "Billing Receipt"} · {invoice.invoice_number}
          </span>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              disabled={busy}
              className="btn-espresso py-1 px-3"
              onClick={handleDownloadPdf}
            >
              <FileDown size={13} /> {downloadingPdf ? "Preparing..." : "Download PDF"}
            </button>
            <button type="button" disabled={busy} className="btn-stone-outline py-1 px-3" onClick={() => window.print()}>
              <Printer size={13} /> Print
            </button>
            {onSendEmail && (
              <button
                type="button"
                disabled={busy}
                className="btn-stone-outline py-1 px-3"
                onClick={() => onSendEmail(invoice)}
              >
                <Mail size={13} /> {sendingEmail ? "Sending Email..." : "Email Invoice"}
              </button>
            )}
            {onShareWhatsapp && (
              <button
                type="button"
                disabled={busy}
                className="btn-whatsapp-subtle py-1 px-3"
                onClick={() => onShareWhatsapp(invoice)}
              >
                <MessageCircle size={13} /> {sharingWhatsapp ? "Preparing PDF..." : "WhatsApp"}
              </button>
            )}
            <button
              type="button"
              autoFocus
              className="modal-close-btn position-static"
              onClick={onClose}
              aria-label="Close invoice preview"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Inline Delivery Status & Errors Banner */}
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
                aria-label="Dismiss status message"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* WhatsApp File Share & Short-Lived Signed URL Tray */}
        {whatsappShare && whatsappShare.invoiceNumber === invoice.invoice_number && (
          <div
            className="px-4 py-3 border-bottom bg-white small no-print"
            style={{ borderColor: "var(--line)" }}
          >
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <div>
                <span className="fw-semibold text-ink">
                  WhatsApp Share Ready for +{whatsappShare.normalizedPhone}
                </span>
                <span className="x-small text-muted-stone ms-2">
                  Secure link expires in {Math.round((whatsappShare.expiresInSeconds || 900) / 60)} mins
                </span>
              </div>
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
                <ExternalLink size={13} /> Open WhatsApp with Secure PDF Link
              </a>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                onClick={handleDownloadPdf}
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
            <div className="x-small text-muted-stone mt-2">
              {whatsappShare.cloudDelivery?.configured && !whatsappShare.cloudDelivery?.sent
                ? `WhatsApp Cloud API note: ${whatsappShare.cloudDelivery.reason} — use Native Share or the secure expiring link above.`
                : "Mobile browsers with Web Share support can send the actual PDF directly into WhatsApp; Desktop users can send the expiring signed link or attach the downloaded PDF manually."}
            </div>
          </div>
        )}

        {/* Printable Ivory & Olive Sheet */}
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
                  {CONTACT_INFO.email} · {CONTACT_INFO.whatsappDisplay} · {getWebsiteUrl().replace(/^https?:\/\//, "")}
                </div>
                {isTaxInvoice && (
                  <div className="x-small fw-semibold mt-1" style={{ color: "#e0c690" }}>
                    GSTIN: {invoice.gstin_snapshot}
                  </div>
                )}
              </div>
            </div>

            <div className="text-md-end">
              <div className="x-small fw-bold tracking-wide text-uppercase" style={{ color: "#e0c690" }}>
                {isTaxInvoice ? "Tax Invoice" : "Billing Receipt"}
              </div>
              <div className="font-serif fs-5 fw-bold text-white">{invoice.invoice_number}</div>
              <div className="x-small text-white opacity-75">
                Date:{" "}
                {new Date(invoice.issued_at || Date.now()).toLocaleDateString("en-IN", {
                  dateStyle: "medium",
                })}
              </div>
              <div className="x-small text-white opacity-75">
                Ref: {invoice.booking_reference || `#${invoice.booking_id}`}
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
                <div className="fw-semibold text-ink">{invoice.guest_name}</div>
                <div className="x-small text-secondary-stone">Phone: {invoice.guest_phone}</div>
                <div className="x-small text-secondary-stone">Email: {invoice.guest_email}</div>
                <div className="x-small text-secondary-stone">
                  Guests: {invoice.adults || 1} Adult(s)
                  {Number(invoice.children) > 0 ? `, ${invoice.children} Child(ren)` : ""}
                </div>
                {invoice.billing_address && (
                  <div className="x-small text-muted-stone mt-1">Address: {invoice.billing_address}</div>
                )}
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 rounded border bg-white h-100" style={{ borderColor: "#cbd4cd" }}>
                <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                  Stay Information
                </div>
                <div className="fw-semibold text-ink">{invoice.room_type_name || "Homestay Services Only"}</div>
                <div className="x-small text-secondary-stone">
                  Assigned Room:{" "}
                  {isServicesOnly ? "Services Only" : invoice.assigned_room_number || "Pending Assignment"}
                </div>
                <div className="x-small text-secondary-stone">
                  {isServicesOnly
                    ? `Visit / Event Date: ${invoice.check_in}`
                    : `Check-In: ${invoice.check_in} (${CONTACT_INFO.checkInTime})`}
                </div>
                {!isServicesOnly && (
                  <div className="x-small text-secondary-stone">
                    Check-Out: {invoice.check_out} ({CONTACT_INFO.checkOutTime}) · {invoice.nights} Night(s)
                  </div>
                )}
                <div className="x-small text-muted-stone mt-1">Status: {invoice.booking_status}</div>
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
                {items.map((item, i) => {
                  const rateIncl = Number(item.unitRateInclusive ?? item.unit_rate_inclusive ?? 0);
                  const totalAmt = Number(item.totalAmount ?? item.total_amount ?? 0);
                  const gstRate = Number(item.gstRate ?? item.gst_rate ?? 0);
                  const treatment = item.taxTreatment ?? item.tax_treatment ?? "taxable";
                  return (
                    <tr key={item.id || i}>
                      <td>{item.serialNo ?? item.serial_no ?? i + 1}</td>
                      <td>
                        <div className="fw-medium text-ink">{item.description}</div>
                        {isTaxInvoice && (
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
                  <strong>{invoice.payment_status}</strong>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary-stone">Method:</span>
                  <span>{invoice.payment_method || "Pay on Arrival"}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary-stone">Reference:</span>
                  <span>{invoice.payment_reference || "—"}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary-stone">Advance Paid:</span>
                  <span>{formatPrice(invoice.advance_payment)}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary-stone">Amount Received:</span>
                  <span>{formatPrice(invoice.amount_received)}</span>
                </div>
                <div className="d-flex justify-content-between pt-2 border-top fw-bold text-accent">
                  <span>Outstanding Balance:</span>
                  <span>{formatPrice(invoice.outstanding_balance)}</span>
                </div>
                <div className="x-small text-muted-stone mt-2">
                  {isTaxInvoice
                    ? "GST is extracted from GST-inclusive tariff rates; no additional tax is charged."
                    : "Non-GST Billing Receipt. All displayed prices are inclusive of applicable charges."}
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 rounded border bg-white h-100 small" style={{ borderColor: "#cbd4cd" }}>
                <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
                  {isTaxInvoice ? "Tax & Grand Total" : "Billing Totals"}
                </div>
                {Number(invoice.discount_amount) > 0 && (
                  <>
                    <div className="d-flex justify-content-between mb-1 text-secondary-stone">
                      <span>Gross Amount (Inclusive):</span>
                      <span>{formatPrice(invoice.gross_inclusive_total)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-1 text-danger">
                      <span>Discount:</span>
                      <span>- {formatPrice(invoice.discount_amount)}</span>
                    </div>
                  </>
                )}
                {isTaxInvoice ? (
                  <>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-secondary-stone">Total Taxable Value:</span>
                      <span>{formatPrice(invoice.total_taxable_value)}</span>
                    </div>
                    {invoice.supply_type === "inter_state" ? (
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-secondary-stone">IGST (Extracted):</span>
                        <span>{formatPrice(invoice.igst_amount)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">CGST (Extracted):</span>
                          <span>{formatPrice(invoice.cgst_amount)}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-secondary-stone">SGST (Extracted):</span>
                          <span>{formatPrice(invoice.sgst_amount)}</span>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-secondary-stone">Subtotal (Inclusive):</span>
                    <span>{formatPrice(invoice.grand_total)}</span>
                  </div>
                )}
                <div
                  className="d-flex justify-content-between p-2 rounded text-white fw-bold my-2"
                  style={{ backgroundColor: "#344a3b" }}
                >
                  <span>Grand Total</span>
                  <span>{formatPrice(invoice.grand_total)}</span>
                </div>
                <div className="d-flex justify-content-between mb-1 text-secondary-stone">
                  <span>Less Amount Received:</span>
                  <span>- {formatPrice(invoice.amount_received)}</span>
                </div>
                <div className="d-flex justify-content-between fw-bold text-ink">
                  <span>Balance Due:</span>
                  <span>{formatPrice(invoice.outstanding_balance)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-end pt-4 mt-3 border-top" style={{ borderColor: "#cbd4cd" }}>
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
      </div>
    </div>
  );
}
