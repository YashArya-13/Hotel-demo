import React, { useMemo, useState } from "react";
import {
  Star,
  ShieldCheck,
  Check,
  XCircle,
  EyeOff,
  RotateCcw,
  Sparkles,
  Trash2,
  Eye,
  Download,
  MessageCircle,
  Search,
  Lock,
} from "lucide-react";

const STATUS_STYLE = {
  pending: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
  approved: "bg-success-subtle text-success-emphasis border-success-subtle",
  rejected: "bg-danger-subtle text-danger border-danger-subtle",
  hidden: "bg-secondary-subtle text-secondary-emphasis border-secondary-subtle",
};

function escapeCsvCell(val) {
  const s = String(val ?? "");
  const formulaSafe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export default function AdminGuestReviewsPanel({
  reviews = [],
  moderationLogs = [],
  bookings = [],
  isAdmin = false,
  onApprove,
  onReject,
  onHide,
  onRestore,
  onToggleFeature,
  onSaveResponse,
  onDeletePermanent,
  busyId = null,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [verifiedFilter, setVerifiedFilter] = useState("all");
  const [consentFilter, setConsentFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [selectedReview, setSelectedReview] = useState(null);
  const [reasonInput, setReasonInput] = useState("");
  const [responseInput, setResponseInput] = useState("");
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'hide' | 'delete' | 'reject', review }

  const stats = useMemo(() => {
    const total = reviews.length;
    const pending = reviews.filter((r) => r.status === "pending").length;
    const approved = reviews.filter((r) => r.status === "approved").length;
    const rejected = reviews.filter((r) => r.status === "rejected").length;
    const hidden = reviews.filter((r) => r.status === "hidden").length;
    const verified = reviews.filter((r) => Boolean(r.is_verified_stay)).length;
    const avgRating =
      total > 0
        ? (reviews.reduce((sum, r) => sum + (Number(r.overall_rating) || 0), 0) / total).toFixed(1)
        : "0.0";

    return { total, pending, approved, rejected, hidden, verified, avgRating };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = reviews.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (verifiedFilter === "verified" && !r.is_verified_stay) return false;
      if (verifiedFilter === "unverified" && r.is_verified_stay) return false;
      if (consentFilter === "consented" && !r.publication_consent) return false;
      if (consentFilter === "private" && r.publication_consent) return false;
      if (!q) return true;

      const linkedBk = bookings.find((b) => Number(b.id) === Number(r.booking_id));
      const haystack = [
        r.guest_name,
        r.display_name,
        r.guest_email,
        r.booking_reference_submitted,
        linkedBk?.reference,
        r.review_title,
        r.review_text,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });

    list.sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.created_at) - new Date(b.created_at);
      }
      if (sortBy === "highest_rating") {
        return Number(b.overall_rating) - Number(a.overall_rating) || new Date(b.created_at) - new Date(a.created_at);
      }
      if (sortBy === "lowest_rating") {
        return Number(a.overall_rating) - Number(b.overall_rating) || new Date(b.created_at) - new Date(a.created_at);
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

    return list;
  }, [reviews, bookings, search, statusFilter, verifiedFilter, consentFilter, sortBy]);

  function openInspector(rev) {
    setSelectedReview(rev);
    setReasonInput(rev.moderation_reason || "");
    setResponseInput(rev.management_response || "");
    setConfirmAction(null);
  }

  function handleExportCsv() {
    const headers = [
      "Submitted At",
      "Guest Name",
      "Display Name",
      "Email",
      "Booking Ref",
      "Verified Stay",
      "Consent",
      "Status",
      "Featured",
      "Overall",
      "Cleanliness",
      "Hospitality",
      "Food",
      "Facilities",
      "Title",
      "Review",
      "Private Suggestions",
      "Management Response",
      "Moderation Reason",
    ];

    const rows = filteredReviews.map((r) => {
      const linkedBk = bookings.find((b) => Number(b.id) === Number(r.booking_id));
      return [
        r.created_at,
        r.guest_name,
        r.display_name,
        r.guest_email,
        linkedBk?.reference || r.booking_reference_submitted || "",
        r.is_verified_stay ? "Yes" : "No",
        r.publication_consent ? "Yes" : "No",
        r.status,
        r.is_featured ? "Yes" : "No",
        r.overall_rating,
        r.cleanliness_rating,
        r.hospitality_rating,
        r.food_rating,
        r.facilities_rating,
        r.review_title,
        r.review_text,
        r.private_suggestions || "",
        r.management_response || "",
        r.moderation_reason || "",
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Mulberry-Guest-Feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeLogs = selectedReview
    ? moderationLogs.filter((l) => l.review_id === selectedReview.id)
    : [];

  return (
    <div className="d-flex flex-column gap-4">
      {/* 7 Summary Cards */}
      <div className="row g-2">
        {[
          { label: "Total Reviews", value: stats.total, tone: "text-ink" },
          { label: "Pending", value: stats.pending, tone: "text-warning-emphasis" },
          { label: "Published", value: stats.approved, tone: "text-success-emphasis" },
          { label: "Rejected", value: stats.rejected, tone: "text-danger" },
          { label: "Hidden", value: stats.hidden, tone: "text-secondary-emphasis" },
          { label: "Avg Rating", value: `${stats.avgRating} ★`, tone: "text-accent" },
          { label: "Verified Stays", value: stats.verified, tone: "text-accent" },
        ].map((card) => (
          <div className="col-6 col-md-4 col-lg" key={card.label}>
            <div className="p-3 rounded border bg-paper h-100" style={{ borderColor: "var(--line)" }}>
              <div className="x-small text-uppercase tracking-wide text-muted-stone">{card.label}</div>
              <div className={`font-serif fs-4 fw-semibold mt-1 ${card.tone}`}>{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Export */}
      <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h4 className="font-serif text-ink mb-0">Guest Feedback &amp; Moderated Reviews</h4>
            <span className="x-small text-muted-stone">
              Original guest ratings and review copy remain immutable. Moderate only for spam, abuse, PII, fraud, or consent.
            </span>
          </div>
          <button type="button" className="btn-stone-outline py-1 px-3 x-small" onClick={handleExportCsv}>
            <Download size={13} /> Export Feedback CSV
          </button>
        </div>

        <div className="row g-2 mb-3">
          <div className="col-md-4">
            <div className="position-relative">
              <Search size={14} className="position-absolute top-50 translate-middle-y text-muted-stone" style={{ left: "10px" }} />
              <input
                type="search"
                aria-label="Search guest feedback"
                className="clean-input ps-4"
                placeholder="Search guest, booking ref, title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-6 col-md-2">
            <select
              aria-label="Filter by review status"
              className="clean-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Published</option>
              <option value="rejected">Rejected</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select
              aria-label="Filter by stay verification"
              className="clean-select"
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value)}
            >
              <option value="all">All Stays</option>
              <option value="verified">Verified Only</option>
              <option value="unverified">Unverified Only</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select
              aria-label="Filter by publication consent"
              className="clean-select"
              value={consentFilter}
              onChange={(e) => setConsentFilter(e.target.value)}
            >
              <option value="all">All Consent</option>
              <option value="consented">Public Consent</option>
              <option value="private">Private Only</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select
              aria-label="Sort reviews"
              className="clean-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest_rating">Highest Rating</option>
              <option value="lowest_rating">Lowest Rating</option>
            </select>
          </div>
        </div>

        {/* Review Table */}
        <div className="table-responsive">
          <table className="table align-middle mb-0 small">
            <thead>
              <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                <th>Guest &amp; Ref</th>
                <th>Rating</th>
                <th>Review Content</th>
                <th>Date</th>
                <th>Verification / Consent</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-4 text-muted-stone">
                    No guest reviews match the active filters.
                  </td>
                </tr>
              ) : (
                filteredReviews.map((rev) => {
                  const linkedBk = bookings.find((b) => Number(b.id) === Number(rev.booking_id));
                  const bookingRef = linkedBk?.reference || rev.booking_reference_submitted || "Unlinked";
                  const isBusy = busyId === rev.id;
                  return (
                    <tr key={rev.id}>
                      <td>
                        <div className="fw-semibold text-ink">{rev.guest_name}</div>
                        <div className="x-small text-muted-stone">
                          Ref: {bookingRef}
                        </div>
                      </td>
                      <td>
                        <div
                          role="img"
                          aria-label={`${rev.overall_rating} out of 5 stars`}
                          className="fw-semibold text-ink d-inline-flex align-items-center gap-1"
                        >
                          {rev.overall_rating}{" "}
                          <Star
                            size={12}
                            fill="#B68C43"
                            color="#B68C43"
                            aria-hidden="true"
                            focusable="false"
                          />
                        </div>
                        <div className="x-small text-muted-stone">
                          C:{rev.cleanliness_rating} H:{rev.hospitality_rating} F:{rev.food_rating}
                        </div>
                      </td>
                      <td style={{ maxWidth: "260px" }}>
                        <div className="fw-medium text-ink text-truncate">{rev.review_title}</div>
                        <div className="x-small text-secondary-stone text-truncate">{rev.review_text}</div>
                        {rev.private_suggestions && (
                          <div className="x-small text-accent d-inline-flex align-items-center gap-1">
                            <Lock size={10} /> Has Private Note
                          </div>
                        )}
                      </td>
                      <td className="x-small text-muted-stone">
                        {new Date(rev.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </td>
                      <td>
                        <div className="x-small">
                          {rev.is_verified_stay ? (
                            <span className="text-accent fw-semibold d-inline-flex align-items-center gap-1">
                              <ShieldCheck size={12} /> Verified Stay
                            </span>
                          ) : (
                            <span className="text-muted-stone">Unverified</span>
                          )}
                        </div>
                        <div className="x-small text-muted-stone">
                          {rev.publication_consent ? "Consent: Yes" : "Private Only"}
                        </div>
                      </td>
                      <td>
                        <span className={`badge border fw-normal ${STATUS_STYLE[rev.status] || "bg-light text-dark"}`}>
                          {rev.status}
                        </span>
                        {rev.is_featured && (
                          <div className="x-small text-accent fw-semibold mt-1">Featured ★</div>
                        )}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                          <button
                            type="button"
                            disabled={isBusy}
                            className="btn btn-sm btn-outline-secondary"
                            aria-label={`View full feedback from ${rev.guest_name}`}
                            onClick={() => openInspector(rev)}
                          >
                            <Eye size={13} /> Inspect
                          </button>
                          {rev.status === "pending" && rev.publication_consent && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="btn btn-sm btn-success"
                              onClick={() => onApprove(rev)}
                            >
                              <Check size={13} /> Approve
                            </button>
                          )}
                          {rev.status === "approved" && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => onToggleFeature(rev)}
                              >
                                <Sparkles size={13} /> {rev.is_featured ? "Unfeature" : "Feature"}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => setConfirmAction({ type: "hide", review: rev })}
                              >
                                <EyeOff size={13} /> Hide
                              </button>
                            </>
                          )}
                          {rev.status === "hidden" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="btn btn-sm btn-outline-success"
                              onClick={() => onRestore(rev)}
                            >
                              <RotateCcw size={13} /> Restore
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

      {/* Confirmation Dialog for Sensitive Actions (Reject / Hide / Admin Delete) */}
      {confirmAction && (
        <div className="modal-overlay" onClick={() => setConfirmAction(null)}>
          <div
            className="modal-surface p-4"
            style={{ maxWidth: "480px" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="moderation-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h5 id="moderation-confirm-title" className="font-serif text-ink mb-2">
              {confirmAction.type === "delete"
                ? "Permanently Delete Review?"
                : confirmAction.type === "hide"
                ? "Hide Published Review?"
                : "Reject Guest Review?"}
            </h5>
            <p className="small text-secondary-stone mb-3">
              {confirmAction.type === "delete"
                ? `This permanently deletes the review from ${confirmAction.review.guest_name}. Only Administrators can perform this action.`
                : confirmAction.type === "hide"
                ? `Hiding removes ${confirmAction.review.display_name}'s review from the homepage immediately. Original guest feedback remains preserved and can be restored later.`
                : `Rejecting prevents public publication. Do not reject legitimate low ratings—moderate only for spam, abuse, PII exposure, fraud, or irrelevant text.`}
            </p>
            {(confirmAction.type === "reject" || confirmAction.type === "hide") && (
              <div className="mb-3">
                <label htmlFor="confirm-mod-reason" className="clean-label">
                  Moderation Reason {confirmAction.type === "reject" ? "(Required)" : "(Optional)"}
                </label>
                <input
                  id="confirm-mod-reason"
                  type="text"
                  className="clean-input"
                  placeholder="e.g. Contains phone number / spam link / abusive text"
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                />
              </div>
            )}
            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn-stone-outline py-1 px-3" onClick={() => setConfirmAction(null)}>
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmAction.review.id}
                className={`btn btn-sm ${
                  confirmAction.type === "delete" || confirmAction.type === "reject"
                    ? "btn-danger"
                    : "btn-dark"
                }`}
                onClick={async () => {
                  const target = confirmAction.review;
                  if (confirmAction.type === "hide") {
                    await onHide(target, reasonInput);
                  } else if (confirmAction.type === "reject") {
                    if (!reasonInput.trim()) return;
                    await onReject(target, reasonInput.trim());
                  } else if (confirmAction.type === "delete" && isAdmin) {
                    await onDeletePermanent(target);
                  }
                  setConfirmAction(null);
                  if (selectedReview?.id === target.id) setSelectedReview(null);
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Feedback Inspector & Response Modal */}
      {selectedReview && (
        <div className="modal-overlay" onClick={() => setSelectedReview(null)}>
          <div
            className="modal-surface p-4 p-md-5"
            style={{ maxWidth: "740px" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-inspector-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
              <div>
                <span className={`badge border fw-normal me-2 ${STATUS_STYLE[selectedReview.status] || "bg-light text-dark"}`}>
                  {selectedReview.status}
                </span>
                {selectedReview.is_verified_stay && (
                  <span className="x-small fw-semibold text-accent d-inline-flex align-items-center gap-1">
                    <ShieldCheck size={13} /> Verified Stay
                  </span>
                )}
                <h4 id="review-inspector-title" className="font-serif text-ink mt-1 mb-0">
                  {selectedReview.review_title}
                </h4>
              </div>
              <button
                type="button"
                className="modal-close-btn position-static"
                aria-label="Close review details"
                onClick={() => setSelectedReview(null)}
              >
                ×
              </button>
            </div>

            <div className="row g-2 small mb-3 p-3 rounded border bg-linen" style={{ borderColor: "var(--line)" }}>
              <div className="col-md-6">
                <div><strong>Guest:</strong> {selectedReview.guest_name}</div>
                <div><strong>Display Name:</strong> {selectedReview.display_name}</div>
                <div><strong>Email (Internal):</strong> {selectedReview.guest_email}</div>
              </div>
              <div className="col-md-6">
                <div><strong>Submitted Ref:</strong> {selectedReview.booking_reference_submitted || "—"}</div>
                <div><strong>Consent to Publish:</strong> {selectedReview.publication_consent ? "Yes" : "No (Private Only)"}</div>
                <div><strong>Submitted:</strong> {new Date(selectedReview.created_at).toLocaleString()}</div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-3 small mb-3">
              <span><strong>Overall:</strong> {selectedReview.overall_rating}/5 <span aria-hidden="true">★</span></span>
              <span><strong>Cleanliness:</strong> {selectedReview.cleanliness_rating}/5</span>
              <span><strong>Hospitality:</strong> {selectedReview.hospitality_rating}/5</span>
              <span><strong>Food:</strong> {selectedReview.food_rating}/5</span>
              <span><strong>Facilities:</strong> {selectedReview.facilities_rating}/5</span>
            </div>

            <div className="p-3 rounded border bg-white mb-3" style={{ borderColor: "var(--line)" }}>
              <div className="x-small fw-bold text-uppercase tracking-wide text-muted-stone mb-1">
                Original Guest Review (Immutable)
              </div>
              <p className="small text-ink mb-0">{selectedReview.review_text}</p>
            </div>

            {selectedReview.private_suggestions && (
              <div className="p-3 rounded border bg-warning-subtle mb-3 small">
                <div className="x-small fw-bold text-uppercase tracking-wide text-warning-emphasis mb-1">
                  Private Suggestions (Never Public)
                </div>
                <div>{selectedReview.private_suggestions}</div>
              </div>
            )}

            {/* Management Response */}
            <div className="mb-3">
              <label htmlFor="mod-mgmt-response" className="clean-label d-inline-flex align-items-center gap-1">
                <MessageCircle size={13} /> Management Response (Public when Approved)
              </label>
              <div className="d-flex flex-column flex-md-row gap-2">
                <textarea
                  id="mod-mgmt-response"
                  rows={2}
                  className="clean-textarea flex-grow-1"
                  placeholder="Write a polite, transparent management reply..."
                  value={responseInput}
                  onChange={(e) => setResponseInput(e.target.value)}
                />
                <button
                  type="button"
                  disabled={busyId === selectedReview.id}
                  className="btn-espresso align-self-md-end"
                  onClick={async () => {
                    await onSaveResponse(selectedReview, responseInput.trim());
                    setSelectedReview((prev) =>
                      prev ? { ...prev, management_response: responseInput.trim() } : null
                    );
                  }}
                >
                  Save Response
                </button>
              </div>
            </div>

            {/* Moderation Actions */}
            <div className="d-flex flex-wrap gap-2 pt-3 border-top mb-3" style={{ borderColor: "var(--line)" }}>
              {selectedReview.publication_consent && selectedReview.status !== "approved" && (
                <button
                  type="button"
                  disabled={busyId === selectedReview.id}
                  className="btn btn-sm btn-success"
                  onClick={async () => {
                    await onApprove(selectedReview);
                    setSelectedReview(null);
                  }}
                >
                  <Check size={13} /> Approve &amp; Publish
                </button>
              )}
              {selectedReview.status === "approved" && (
                <>
                  <button
                    type="button"
                    disabled={busyId === selectedReview.id}
                    className="btn btn-sm btn-outline-primary"
                    onClick={async () => {
                      await onToggleFeature(selectedReview);
                      setSelectedReview(null);
                    }}
                  >
                    <Sparkles size={13} /> {selectedReview.is_featured ? "Unfeature" : "Feature on Homepage"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === selectedReview.id}
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setConfirmAction({ type: "hide", review: selectedReview })}
                  >
                    <EyeOff size={13} /> Hide Review
                  </button>
                </>
              )}
              {selectedReview.status !== "rejected" && (
                <button
                  type="button"
                  disabled={busyId === selectedReview.id}
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => setConfirmAction({ type: "reject", review: selectedReview })}
                >
                  <XCircle size={13} /> Reject with Reason
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  disabled={busyId === selectedReview.id}
                  className="btn btn-sm btn-danger ms-auto"
                  onClick={() => setConfirmAction({ type: "delete", review: selectedReview })}
                >
                  <Trash2 size={13} /> Delete Permanently
                </button>
              )}
            </div>

            {/* Moderation History */}
            {activeLogs.length > 0 && (
              <div className="pt-2 border-top" style={{ borderColor: "var(--line)" }}>
                <div className="x-small fw-bold text-uppercase tracking-wide text-muted-stone mb-2">
                  Moderation Audit History
                </div>
                <div className="d-flex flex-column gap-1 x-small text-secondary-stone">
                  {activeLogs.slice(0, 8).map((log) => (
                    <div key={log.id}>
                      <strong>{log.action.toUpperCase()}</strong> ({log.previous_status || "new"} → {log.new_status || "deleted"})
                      {log.reason ? ` · Reason: ${log.reason}` : ""} · {new Date(log.created_at).toLocaleString()}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
