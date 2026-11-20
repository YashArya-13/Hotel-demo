import React from "react";
import { X, Printer, Calendar, MapPin, CheckCircle, QrCode, Phone, Mail, ShieldCheck } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";

export default function BookingVoucherModal({ booking, onClose }) {
  if (!booking) return null;
  const { formatPrice } = useCurrency();

  const handlePrint = () => {
    window.print();
  };

  // Generate .ics calendar file download
  const handleDownloadCalendar = () => {
    const checkInClean = booking.check_in.replace(/-/g, "");
    const checkOutClean = booking.check_out.replace(/-/g, "");
    
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Mulberry Hotel//Reservation Voucher//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `SUMMARY:Stay at Mulberry Hotel & Reserve (${booking.room_type_name || "Suite"})`,
      `DESCRIPTION:Reservation Reference #${booking.id}\\nGuest: ${booking.guest_name}\\nRoom: ${booking.room_type_name}\\nConcierge: +91 95488 14363`,
      `LOCATION:Bailpokhra, Ramnagar, Nainital District, Uttarakhand, 244715, India`,
      `DTSTART;VALUE=DATE:${checkInClean}`,
      `DTEND;VALUE=DATE:${checkOutClean}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `Mulberry-Hotel-Stay-#${booking.id}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Google Calendar URL generator
  const getGoogleCalendarUrl = () => {
    const start = booking.check_in.replace(/-/g, "");
    const end = booking.check_out.replace(/-/g, "");
    const title = encodeURIComponent(`Stay at Mulberry Hotel & Reserve (${booking.room_type_name})`);
    const details = encodeURIComponent(`Reservation #${booking.id}\nGuest: ${booking.guest_name}\nRoom: ${booking.room_type_name}\nConcierge: +91 95488 14363`);
    const location = encodeURIComponent("Bailpokhra, Ramnagar, Nainital District, Uttarakhand, 244715, India");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
  };

  return (
    <div className="luxury-modal-backdrop" onClick={onClose}>
      <div 
        className="luxury-voucher-container shadow-luxury"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        {/* Actions Bar */}
        <div className="voucher-actions-bar d-flex justify-content-between align-items-center p-3 border-bottom border-secondary border-opacity-25 bg-noir">
          <div className="d-flex align-items-center gap-2">
            <span className="gold-badge">CONFIRMED FOLIO</span>
            <span className="text-muted-luxury small">Ref: #{booking.id}</span>
          </div>
          <div className="d-flex gap-2">
            <button className="btn btn-luxury-gold btn-sm d-flex align-items-center gap-1" onClick={handlePrint}>
              <Printer size={14} /> Print Voucher
            </button>
            <button className="luxury-modal-close position-static" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Voucher Paper */}
        <div className="voucher-paper p-4 p-md-5" id="printable-voucher">
          {/* Header */}
          <div className="d-flex justify-content-between align-items-start border-bottom pb-4 mb-4">
            <div className="d-flex align-items-center gap-3">
              <div className="brand-crest">
                <span className="crest-letter">M</span>
              </div>
              <div>
                <h2 className="brand-title mb-0 text-dark">MULBERRY</h2>
                <span className="brand-subtitle text-dark opacity-75">HOTEL & PRIVATE RESERVE · RAMNAGAR</span>
              </div>
            </div>
            <div className="text-end">
              <div className="fw-bold text-dark font-serif fs-4">STAY VOUCHER</div>
              <div className="text-muted small">Issued on {new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}</div>
            </div>
          </div>

          {/* Guest & Reservation Grid */}
          <div className="row g-4 mb-4">
            <div className="col-sm-6">
              <div className="voucher-box">
                <span className="voucher-box-label">PRIMARY GUEST DETAILS</span>
                <strong className="d-block fs-5 font-serif text-dark mt-1">{booking.guest_name}</strong>
                <div className="text-muted small mt-1">
                  <div><Phone size={12} className="me-1" /> {booking.phone}</div>
                  <div><Mail size={12} className="me-1" /> {booking.email}</div>
                </div>
              </div>
            </div>

            <div className="col-sm-6">
              <div className="voucher-box">
                <span className="voucher-box-label">RESERVATION SUMMARY</span>
                <strong className="d-block fs-5 font-serif text-dark mt-1">{booking.room_type_name || "Sanctuary Suite"}</strong>
                <div className="text-muted small mt-1">
                  <div>Guests: {booking.guests} Guests</div>
                  <div>Status: Confirmed Enquiry</div>
                </div>
              </div>
            </div>
          </div>

          {/* Stay Dates Band */}
          <div className="stay-dates-band p-3 mb-4 d-flex justify-content-around text-center border">
            <div>
              <span className="small text-muted d-block text-uppercase">Check-In</span>
              <strong className="fs-5 text-dark font-serif">{booking.check_in}</strong>
              <small className="d-block text-muted">From 2:00 PM</small>
            </div>
            <div className="border-end"></div>
            <div>
              <span className="small text-muted d-block text-uppercase">Check-Out</span>
              <strong className="fs-5 text-dark font-serif">{booking.check_out}</strong>
              <small className="d-block text-muted">Until 11:00 AM</small>
            </div>
          </div>

          {/* Concierge Notes */}
          {booking.message && (
            <div className="mb-4 p-3 bg-light border">
              <span className="voucher-box-label d-block mb-1">SPECIAL PREFERENCES & CONCIERGE ADD-ONS</span>
              <p className="small text-muted mb-0">{booking.message}</p>
            </div>
          )}

          {/* Digital Verification & Check-in QR */}
          <div className="d-flex justify-content-between align-items-center pt-4 border-top">
            <div className="small text-muted max-w-400">
              <div className="d-flex align-items-center gap-1 text-dark fw-bold mb-1">
                <MapPin size={14} className="gold-text" /> Bailpokhra, Ramnagar, Nainital, Uttarakhand - 244715
              </div>
              <div>Present this voucher or confirmation reference #{booking.id} at the Front Desk upon arrival.</div>
            </div>
            <div className="text-center p-2 border bg-light">
              <QrCode size={64} className="text-dark" />
              <div className="x-small text-muted mt-1">#REF-{booking.id}</div>
            </div>
          </div>

          {/* Calendar Actions */}
          <div className="d-flex flex-wrap gap-2 justify-content-center pt-4 mt-4 border-top no-print">
            <button className="btn btn-luxury-outline-dark btn-sm d-flex align-items-center gap-2" onClick={handleDownloadCalendar}>
              <Calendar size={14} /> Download .ICS (Apple / Outlook)
            </button>
            <a 
              href={getGoogleCalendarUrl()} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="btn btn-luxury-gold btn-sm d-flex align-items-center gap-2"
            >
              <Calendar size={14} /> Add to Google Calendar
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
