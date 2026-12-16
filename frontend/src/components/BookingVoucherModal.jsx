import React, { useEffect } from "react";
import { X, Printer, Calendar, MapPin, QrCode, Phone, Mail, CheckCircle, FileDown } from "lucide-react";
import { generateBookingPdf } from "../utils/bookingPdf";
import { HOTEL_INFO } from "../services/hotelService";
import { CONTACT_INFO } from "../config/contactConfig";
import { useCurrency } from "../context/CurrencyContext";

export default function BookingVoucherModal({ booking, onClose }) {
  const { formatPrice } = useCurrency();
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!booking) return null;

  const handleDownloadCalendar = () => {
    const checkInClean = booking.check_in.replace(/-/g, "");
    const checkOutClean = booking.check_out.replace(/-/g, "");

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Mulberry Homestays//Reservation Voucher//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `SUMMARY:Stay at ${CONTACT_INFO.businessName} (${booking.room_type_name || "Suite"})`,
      `DESCRIPTION:Reservation Reference #${booking.id}\\nGuest: ${booking.guest_name}\\nSuite: ${booking.room_type_name}\\nDirections: ${HOTEL_INFO.googleMapsUrl}\\nConcierge: ${CONTACT_INFO.phoneDisplay} | ${CONTACT_INFO.email}`,
      `LOCATION:${CONTACT_INFO.location}`,
      `DTSTART;VALUE=DATE:${checkInClean}`,
      `DTEND;VALUE=DATE:${checkOutClean}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `Mulberry-Hotel-Stay-${booking.id}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getGoogleCalendarUrl = () => {
    const start = booking.check_in.replace(/-/g, "");
    const end = booking.check_out.replace(/-/g, "");
    const title = encodeURIComponent(`Stay at ${CONTACT_INFO.businessName} (${booking.room_type_name})`);
    const details = encodeURIComponent(
      `Reservation #${booking.id}\nGuest: ${booking.guest_name}\nSuite: ${booking.room_type_name}\nDirections: ${HOTEL_INFO.googleMapsUrl}\nConcierge: ${CONTACT_INFO.phoneDisplay} | ${CONTACT_INFO.email}`
    );
    const location = encodeURIComponent(CONTACT_INFO.location);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-surface"
        style={{ maxWidth: "780px" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-modal-title"
      >
        <div className="d-flex justify-content-between align-items-center p-3 px-4 border-bottom bg-linen no-print" style={{ borderColor: "var(--line)" }}>
          <span id="voucher-modal-title" className="x-small text-uppercase tracking-wide fw-semibold text-accent">
            {booking.reference || `Folio #${booking.id}`} · {booking.status || "Pending Confirmation"}
          </span>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn-stone-outline py-2 px-3"
              onClick={() => generateBookingPdf(booking, formatPrice(booking.estimated_total)).download()}
            >
              <FileDown size={13} /> Download Reservation PDF
            </button>
            <button type="button" className="btn-espresso py-2 px-3" onClick={() => window.print()}>
              <Printer size={13} /> Print Voucher
            </button>
            <button
              type="button"
              autoFocus
              className="modal-close-btn position-static"
              onClick={onClose}
              aria-label="Close reservation voucher"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-4 p-md-5" id="printable-voucher">
          <div className="d-flex flex-wrap justify-content-between align-items-start border-bottom pb-4 mb-4 gap-3" style={{ borderColor: "var(--line)" }}>
            <div>
              <h2 className="brand-wordmark text-ink mb-0">MULBERRY HOMESTAYS</h2>
              <span className="x-small text-muted-stone text-uppercase tracking-wide">
                Bailpokhra · Ramnagar · Nainital · Uttarakhand
              </span>
            </div>
            <div className="text-md-end">
              <div className="font-serif fs-4 text-ink">STAY VOUCHER</div>
              <div className="x-small text-muted-stone">
                Issued {new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}
              </div>
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-sm-6">
              <div className="p-3 rounded border bg-linen" style={{ borderColor: "var(--line)" }}>
                <span className="x-small text-uppercase tracking-wide text-muted-stone">Guest</span>
                <div className="font-serif fs-4 text-ink mt-1">{booking.guest_name}</div>
                <div className="small text-secondary-stone mt-1">
                  <div><Phone size={12} className="me-1" /> {booking.phone}</div>
                  <div><Mail size={12} className="me-1" /> {booking.email}</div>
                </div>
              </div>
            </div>

            <div className="col-sm-6">
              <div className="p-3 rounded border bg-linen" style={{ borderColor: "var(--line)" }}>
                <span className="x-small text-uppercase tracking-wide text-muted-stone">
                  {!booking.room_type_id && !booking.room_type ? "Booking Package" : "Suite"}
                </span>
                <div className="font-serif fs-4 text-ink mt-1">
                  {booking.room_type_name || "Homestay Services Only"}
                </div>
                <div className="small text-secondary-stone mt-1">
                  <div>Guests: {booking.guests}</div>
                  <div>Status: {booking.status || "Pending Confirmation"}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded border mb-4 d-flex justify-content-around text-center" style={{ borderColor: "var(--line)" }}>
            <div>
              <span className="x-small text-uppercase tracking-wide text-muted-stone d-block">
                {!booking.room_type_id && !booking.room_type ? "Visit / Event Date" : "Check-In"}
              </span>
              <strong className="font-serif fs-4 text-ink">{booking.check_in}</strong>
              <small className="d-block text-muted-stone">
                {!booking.room_type_id && !booking.room_type ? "Day / Event Slot" : "From 2:00 PM"}
              </small>
            </div>
            {Boolean(booking.room_type_id || booking.room_type) && (
              <>
                <div className="border-end" style={{ borderColor: "var(--line)" }}></div>
                <div>
                  <span className="x-small text-uppercase tracking-wide text-muted-stone d-block">Check-Out</span>
                  <strong className="font-serif fs-4 text-ink">{booking.check_out}</strong>
                  <small className="d-block text-muted-stone">Until 11:00 AM</small>
                </div>
              </>
            )}
          </div>

          {booking.message && (
            <div className="p-3 rounded border mb-4 bg-linen" style={{ borderColor: "var(--line)" }}>
              <span className="x-small text-uppercase tracking-wide text-muted-stone d-block mb-1">
                Preferences
              </span>
              <p className="small text-secondary-stone mb-0" style={{ whiteSpace: "pre-line" }}>
                {booking.message}
              </p>
            </div>
          )}

          <div className="d-flex justify-content-between align-items-center pt-4 border-top gap-3 flex-wrap" style={{ borderColor: "var(--line)" }}>
            <div className="small text-secondary-stone max-w-400">
              <a
                href={HOTEL_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="fw-medium text-ink mb-1 d-inline-flex align-items-center gap-1 text-decoration-none"
              >
                <MapPin size={14} className="text-accent" /> Bailpokhra, Ramnagar, Nainital, Uttarakhand 244715 · View on Google Maps
              </a>
              <div>Present folio reference #{booking.id} at reception upon arrival.</div>
            </div>
            <div className="text-center p-2 rounded border bg-linen" style={{ borderColor: "var(--line)" }}>
              <QrCode size={52} className="text-ink" />
              <div className="x-small text-muted-stone mt-1">REF #{booking.id}</div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 justify-content-center pt-4 mt-4 border-top no-print" style={{ borderColor: "var(--line)" }}>
            <button type="button" className="btn-stone-outline py-2 px-3" onClick={handleDownloadCalendar}>
              <Calendar size={13} /> Download .ICS
            </button>
            <a
              href={getGoogleCalendarUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-espresso py-2 px-3"
            >
              <CheckCircle size={13} /> Google Calendar
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
