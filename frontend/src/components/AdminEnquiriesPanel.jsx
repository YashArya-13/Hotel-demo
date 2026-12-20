import React, { useMemo, useState } from "react";
import {
  Search,
  MessageCircle,
  ArrowRightCircle,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  X,
  Receipt,
} from "lucide-react";
import { getIndiaTodayStr } from "../services/hotelService";

const ENQUIRY_STATUS_BADGE = {
  Pending: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
  Contacted: "bg-primary-subtle text-primary-emphasis border-primary-subtle",
  Converted: "bg-success-subtle text-success-emphasis border-success-subtle",
  Cancelled: "bg-danger-subtle text-danger border-danger-subtle",
};

function addDaysIso(isoDate, days) {
  const base = new Date(`${isoDate}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export default function AdminEnquiriesPanel({
  enquiries = [],
  roomTypes = [],
  physicalRooms = [],
  servicesCatalog = [],
  bookings = [],
  onUpdateStatus,
  onConvertEnquiry,
  onOpenManageBill,
}) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [convertingEnq, setConvertingEnq] = useState(null);
  const [convertForm, setConvertForm] = useState({
    guest_email: "",
    include_room_charge: true,
    room_type_id: "1",
    room_id: "",
    check_in: "",
    check_out: "",
    guests: 2,
    service_ids: [],
    initial_status: "Pending Confirmation",
    notes: "",
  });
  const [convertError, setConvertError] = useState("");
  const [convertingBusy, setConvertingBusy] = useState(false);

  const stats = useMemo(() => {
    const total = enquiries.length;
    const pending = enquiries.filter((e) => e.status === "Pending").length;
    const contacted = enquiries.filter((e) => e.status === "Contacted").length;
    const converted = enquiries.filter((e) => e.status === "Converted").length;
    return { total, pending, contacted, converted };
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "All" && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(e.reference || "").toLowerCase().includes(q) ||
        String(e.guest_name || "").toLowerCase().includes(q) ||
        String(e.phone || "").toLowerCase().includes(q) ||
        String(e.enquiry_type || "").toLowerCase().includes(q) ||
        String(e.additional_requirements || "").toLowerCase().includes(q)
      );
    });
  }, [enquiries, statusFilter, searchQuery]);

  const openConvertModal = (enq) => {
    const today = getIndiaTodayStr();
    const start = enq.check_in || enq.event_date || today;
    const end =
      enq.check_out && enq.check_out > start ? enq.check_out : addDaysIso(start, 1);
    const defaultRoomId = enq.room_type_id
      ? String(enq.room_type_id)
      : String(roomTypes[0]?.id || "1");
    const defaultIncludeRoom = enq.enquiry_type === "Room/Family Stay";

    setConvertForm({
      guest_email: enq.guest_email || "",
      include_room_charge: defaultIncludeRoom,
      room_type_id: defaultRoomId,
      room_id: "",
      check_in: start,
      check_out: end,
      guests: Number(enq.guests || 2),
      service_ids: enq.service_id ? [enq.service_id] : [],
      initial_status: "Pending Confirmation",
      notes: enq.additional_requirements || "",
    });
    setConvertError("");
    setConvertingEnq(enq);
  };

  const handleToggleConvertService = (svcId) => {
    setConvertForm((prev) => ({
      ...prev,
      service_ids: prev.service_ids.includes(svcId)
        ? prev.service_ids.filter((id) => id !== svcId)
        : [...prev.service_ids, svcId],
    }));
  };

  const submitConversion = async (e) => {
    e.preventDefault();
    if (!convertingEnq || convertingBusy) return;
    setConvertError("");
    setConvertingBusy(true);
    try {
      await onConvertEnquiry({
        enquiryId: convertingEnq.id,
        guestEmail: convertForm.guest_email,
        roomTypeId: convertForm.include_room_charge ? Number(convertForm.room_type_id) : null,
        checkIn: convertForm.check_in,
        checkOut: convertForm.check_out,
        guests: Number(convertForm.guests),
        roomId:
          convertForm.include_room_charge && convertForm.room_id
            ? Number(convertForm.room_id)
            : null,
        serviceIds: convertForm.service_ids,
        notes: convertForm.notes,
        initialStatus: convertForm.initial_status,
        includeRoomCharge: convertForm.include_room_charge,
      });
      setConvertingEnq(null);
    } catch (err) {
      setConvertError(err?.message || "Failed to convert enquiry into reservation.");
    } finally {
      setConvertingBusy(false);
    }
  };

  const matchingActiveRooms = useMemo(() => {
    if (!convertForm.include_room_charge || !convertForm.room_type_id) return [];
    return physicalRooms.filter(
      (r) =>
        Number(r.room_type_id) === Number(convertForm.room_type_id) &&
        r.operational_status === "active"
    );
  }, [physicalRooms, convertForm.include_room_charge, convertForm.room_type_id]);

  return (
    <div className="d-flex flex-column gap-4">
      {/* KPI Summary */}
      <div className="row g-3">
        {[
          { label: "Total Enquiries", value: stats.total },
          { label: "Pending Follow-up", value: stats.pending },
          { label: "Contacted", value: stats.contacted },
          { label: "Converted to Booking", value: stats.converted },
        ].map((card) => (
          <div key={card.label} className="col-6 col-md-3">
            <div className="p-3 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <div className="x-small text-uppercase tracking-wide text-muted-stone">{card.label}</div>
              <div className="font-serif fs-3 text-ink fw-semibold">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div className="position-relative flex-grow-1" style={{ maxWidth: "360px" }}>
            <Search
              size={14}
              className="position-absolute text-muted-stone"
              style={{ left: "12px", top: "50%", transform: "translateY(-50%)" }}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search quick enquiries"
              className="clean-input ps-5"
              placeholder="Search ref, guest, phone, or enquiry type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="d-flex flex-wrap gap-2">
            {["All", "Pending", "Contacted", "Converted", "Cancelled"].map((st) => (
              <button
                key={st}
                type="button"
                className={`pill-tab ${statusFilter === st ? "active" : ""}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="table-responsive">
          <table className="table align-middle mb-0 small">
            <thead>
              <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                <th>Ref &amp; Guest</th>
                <th>Enquiry &amp; Dates</th>
                <th>Notifications</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-4 text-muted-stone">
                    No enquiries match the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((enq) => {
                  const isBusy = busyId === enq.id;
                  const linkedBooking = enq.converted_booking_id
                    ? bookings.find((bk) => Number(bk.id) === Number(enq.converted_booking_id))
                    : null;
                  const dateText =
                    enq.enquiry_type === "Room/Family Stay"
                      ? `${enq.check_in} → ${enq.check_out}`
                      : `Date: ${enq.event_date || "Flexible"}`;

                  return (
                    <tr key={enq.id}>
                      <td>
                        <div className="fw-semibold text-ink">{enq.reference}</div>
                        <div className="fw-medium">{enq.guest_name}</div>
                        <div className="x-small text-muted-stone d-flex align-items-center gap-2">
                          <Phone size={11} aria-hidden="true" /> +{enq.phone}
                        </div>
                        <div className="x-small text-muted-stone">
                          {new Date(enq.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                        </div>
                      </td>

                      <td>
                        <div className="fw-medium text-ink">
                          {enq.enquiry_type}
                          {enq.room_type_name ? ` (${enq.room_type_name})` : ""}
                        </div>
                        <div className="x-small text-secondary-stone">
                          {dateText} · {enq.guests} {enq.guests === 1 ? "Guest" : "Guests"}
                        </div>
                        {enq.additional_requirements && (
                          <div className="x-small text-muted-stone mt-1" style={{ maxWidth: "300px" }}>
                            {enq.additional_requirements}
                          </div>
                        )}
                      </td>

                      <td>
                        <div className="d-flex flex-column gap-1 x-small">
                          <span title={enq.email_error || enq.email_message_id || ""}>
                            <Mail size={11} className="me-1" aria-hidden="true" />
                            Email:{" "}
                            <strong
                              className={
                                enq.email_notification_status === "sent"
                                  ? "text-success-emphasis"
                                  : "text-warning-emphasis"
                              }
                            >
                              {enq.email_notification_status}
                            </strong>
                          </span>
                          <span title={enq.whatsapp_error || enq.whatsapp_message_id || ""}>
                            <MessageCircle size={11} className="me-1" aria-hidden="true" />
                            WA:{" "}
                            <strong
                              className={
                                enq.whatsapp_notification_status === "sent"
                                  ? "text-success-emphasis"
                                  : "text-secondary-stone"
                              }
                            >
                              {enq.whatsapp_notification_status}
                            </strong>
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`badge rounded-pill border fw-normal ${
                            ENQUIRY_STATUS_BADGE[enq.status] || "bg-light text-dark"
                          }`}
                        >
                          {enq.status}
                        </span>
                        {linkedBooking && (
                          <div className="x-small text-success-emphasis mt-1">
                            Booking: {linkedBooking.reference}
                          </div>
                        )}
                      </td>

                      <td className="text-end">
                        <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                          <a
                            href={`https://wa.me/${enq.phone}?text=${encodeURIComponent(
                              `Hello ${enq.guest_name}, thank you for your ${enq.enquiry_type} enquiry (${enq.reference}) at Mulberry Homestays!`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-success"
                            title="Message guest on WhatsApp"
                          >
                            <MessageCircle size={12} /> Reply
                          </a>

                          {enq.status === "Pending" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="btn btn-sm btn-outline-primary"
                              onClick={async () => {
                                setBusyId(enq.id);
                                try {
                                  await onUpdateStatus(enq.id, "Contacted");
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                            >
                              <CheckCircle2 size={12} /> Mark Contacted
                            </button>
                          )}

                          {(enq.status === "Pending" || enq.status === "Contacted") && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                className="btn btn-sm btn-dark"
                                onClick={() => openConvertModal(enq)}
                              >
                                <ArrowRightCircle size={12} /> Convert to Booking
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                className="btn btn-sm btn-outline-danger"
                                onClick={async () => {
                                  setBusyId(enq.id);
                                  try {
                                    await onUpdateStatus(enq.id, "Cancelled");
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                              >
                                <XCircle size={12} /> Cancel
                              </button>
                            </>
                          )}

                          {linkedBooking && onOpenManageBill && (
                            <button
                              type="button"
                              className="btn btn-sm btn-dark"
                              onClick={() => onOpenManageBill(linkedBooking)}
                            >
                              <Receipt size={12} /> Manage Bill
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Convert Enquiry -> Reservation Modal */}
      {convertingEnq && (
        <div
          className="modal-backdrop-custom"
          role="dialog"
          aria-modal="true"
          aria-labelledby="convert-enquiry-title"
          onClick={() => !convertingBusy && setConvertingEnq(null)}
        >
          <div
            className="modal-card-custom p-4"
            style={{ maxWidth: "620px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-start mb-3 pb-2 border-bottom" style={{ borderColor: "var(--line)" }}>
              <div>
                <div className="x-small text-uppercase tracking-wide text-accent fw-bold">
                  Convert Quick Enquiry
                </div>
                <h3 id="convert-enquiry-title" className="font-serif fs-4 text-ink mb-0">
                  {convertingEnq.guest_name} · {convertingEnq.reference}
                </h3>
              </div>
              <button
                type="button"
                disabled={convertingBusy}
                aria-label="Close conversion modal"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setConvertingEnq(null)}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={submitConversion} className="d-flex flex-column gap-3">
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="conv-email" className="clean-label">
                    Guest Email (For Booking &amp; Invoices) *
                  </label>
                  <input
                    id="conv-email"
                    type="email"
                    required
                    className="clean-input"
                    placeholder="guest@example.com"
                    value={convertForm.guest_email}
                    onChange={(e) =>
                      setConvertForm((p) => ({ ...p, guest_email: e.target.value }))
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="conv-status" className="clean-label">
                    Initial Booking Status
                  </label>
                  <select
                    id="conv-status"
                    className="clean-select"
                    value={convertForm.initial_status}
                    onChange={(e) =>
                      setConvertForm((p) => ({ ...p, initial_status: e.target.value }))
                    }
                  >
                    <option value="Pending Confirmation">Pending Confirmation</option>
                    <option value="Confirmed">Confirmed (Assign Physical Room)</option>
                  </select>
                </div>

                <div className="col-12">
                  <label htmlFor="conv-include-room" className="d-inline-flex align-items-center gap-2 small">
                    <input
                      id="conv-include-room"
                      type="checkbox"
                      checked={convertForm.include_room_charge}
                      onChange={(e) =>
                        setConvertForm((p) => ({
                          ...p,
                          include_room_charge: e.target.checked,
                          initial_status: e.target.checked ? p.initial_status : "Pending Confirmation",
                        }))
                      }
                    />
                    Include Nightly Room / BHK Accommodation
                  </label>
                </div>

                {convertForm.include_room_charge && (
                  <>
                    <div className="col-md-6">
                      <label htmlFor="conv-room-type" className="clean-label">Room Category *</label>
                      <select
                        id="conv-room-type"
                        className="clean-select"
                        value={convertForm.room_type_id}
                        onChange={(e) =>
                          setConvertForm((p) => ({
                            ...p,
                            room_type_id: e.target.value,
                            room_id: "",
                          }))
                        }
                      >
                        {roomTypes.map((rt) => (
                          <option key={rt.id} value={rt.id}>
                            {rt.name} (₹{Number(rt.price_per_night).toLocaleString("en-IN")}/n)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="conv-phys-room" className="clean-label">
                        Physical Room {convertForm.initial_status === "Confirmed" ? "*" : "(Optional)"}
                      </label>
                      <select
                        id="conv-phys-room"
                        className="clean-select"
                        required={convertForm.initial_status === "Confirmed"}
                        value={convertForm.room_id}
                        onChange={(e) =>
                          setConvertForm((p) => ({ ...p, room_id: e.target.value }))
                        }
                      >
                        <option value="">-- Assign Room --</option>
                        {matchingActiveRooms.map((r) => (
                          <option key={r.id} value={r.id}>
                            Room {r.room_number}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="col-md-4">
                  <label htmlFor="conv-in" className="clean-label">Check-In *</label>
                  <input
                    id="conv-in"
                    type="date"
                    required
                    className="clean-input"
                    value={convertForm.check_in}
                    onChange={(e) =>
                      setConvertForm((p) => ({ ...p, check_in: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-4">
                  <label htmlFor="conv-out" className="clean-label">Check-Out *</label>
                  <input
                    id="conv-out"
                    type="date"
                    required
                    className="clean-input"
                    value={convertForm.check_out}
                    onChange={(e) =>
                      setConvertForm((p) => ({ ...p, check_out: e.target.value }))
                    }
                  />
                </div>
                <div className="col-md-4">
                  <label htmlFor="conv-guests" className="clean-label">Guests *</label>
                  <input
                    id="conv-guests"
                    type="number"
                    min={1}
                    max={50}
                    required
                    className="clean-input"
                    value={convertForm.guests}
                    onChange={(e) =>
                      setConvertForm((p) => ({ ...p, guests: Number(e.target.value || 1) }))
                    }
                  />
                </div>

                <div className="col-12">
                  <span className="clean-label">Included Services</span>
                  <div className="d-flex flex-wrap gap-2">
                    {servicesCatalog.map((svc) => {
                      const active = convertForm.service_ids.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          className={`pill-tab ${active ? "active" : ""}`}
                          onClick={() => handleToggleConvertService(svc.id)}
                        >
                          {svc.name} (₹{Number(svc.price).toLocaleString("en-IN")})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="col-12">
                  <label htmlFor="conv-notes" className="clean-label">Staff Notes</label>
                  <textarea
                    id="conv-notes"
                    rows={2}
                    className="clean-textarea"
                    value={convertForm.notes}
                    onChange={(e) =>
                      setConvertForm((p) => ({ ...p, notes: e.target.value }))
                    }
                  />
                </div>
              </div>

              {convertError && (
                <div role="alert" className="p-2 rounded bg-danger-subtle text-danger x-small">
                  {convertError}
                </div>
              )}

              <div className="d-flex justify-content-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={convertingBusy}
                  className="btn-stone-outline py-1 px-3"
                  onClick={() => setConvertingEnq(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={convertingBusy}
                  className="btn-espresso py-1 px-4"
                >
                  {convertingBusy ? "Converting..." : "Create Reservation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
