import React, { useEffect, useState, useCallback } from "react";
import { Star, ShieldCheck, ChevronLeft, ChevronRight, MessageSquarePlus, MessageCircle } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../services/supabase";
import { fetchPublishedGuestReviews } from "../services/hotelService";
import { Link } from "../context/RouterContext";

function StarRow({ rating, size = 14 }) {
  const rounded = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <span
      role="img"
      className="d-inline-flex align-items-center gap-1"
      aria-label={`${rounded} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill={n <= rounded ? "#B68C43" : "none"}
          color="#B68C43"
          strokeWidth={1.75}
          aria-hidden="true"
          focusable="false"
        />
      ))}
    </span>
  );
}

export default function GuestReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageIndex, setPageIndex] = useState(0);

  const loadReviews = useCallback(async () => {
    const data = await fetchPublishedGuestReviews();
    setReviews(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReviews();

    if (!isSupabaseConfigured || !supabase) return;
    // Listen to zero-PII publish heartbeat table for instant updates when staff approves/hides/responds
    const channel = supabase
      .channel("public-guest-reviews-sync")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "review_publish_events" },
        () => loadReviews()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadReviews]);

  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(reviews.length / pageSize));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const visibleReviews = reviews.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + (Number(r.overall_rating) || 0), 0) / reviews.length
        ).toFixed(1)
      : null;

  return (
    <div className="pb-5 mb-5 border-bottom" style={{ borderColor: "var(--line)" }} id="guest-reviews">
      <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-3">
        <div>
          <span className="eyebrow-label mb-1">Guest Impressions</span>
          <h2 className="editorial-heading mb-1">
            What Our <em>Guests Say.</em>
          </h2>
          {reviews.length > 0 ? (
            <div className="d-inline-flex flex-wrap align-items-center gap-2 small text-secondary-stone">
              <StarRow rating={Math.round(Number(avgRating))} size={15} />
              <strong className="text-ink">{avgRating} / 5</strong>
              <span>
                Average Rating across {reviews.length} Published Guest{" "}
                {reviews.length === 1 ? "Review" : "Reviews"}
              </span>
            </div>
          ) : (
            <p className="small text-secondary-stone mb-0">
              Verified reviews appear here once submitted and approved by management.
            </p>
          )}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {totalPages > 1 && (
            <div className="d-inline-flex align-items-center gap-1 me-1">
              <button
                type="button"
                className="btn-stone-outline py-1 px-2"
                aria-label="Previous guest reviews"
                disabled={safePage === 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <span className="x-small text-muted-stone px-2">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                className="btn-stone-outline py-1 px-2"
                aria-label="Next guest reviews"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          <Link to="/feedback" className="btn-espresso">
            <MessageSquarePlus size={14} aria-hidden="true" /> Share Your Experience
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="row g-4">
          {[1, 2, 3].map((idx) => (
            <div className="col-md-4" key={idx}>
              <div className="p-4 rounded border bg-paper h-100" style={{ borderColor: "var(--line)" }}>
                <div className="placeholder-glow">
                  <span className="placeholder col-5 mb-2" />
                  <span className="placeholder col-10 mb-2" />
                  <span className="placeholder col-8" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-4 p-md-5 rounded border bg-paper text-center" style={{ borderColor: "var(--line)" }}>
          <h3 className="font-serif fs-4 text-ink mb-2">No Published Reviews Yet</h3>
          <p className="small text-secondary-stone mb-3" style={{ maxWidth: "520px", margin: "0 auto" }}>
            We publish only genuine guest feedback submitted with consent after moderation. Recently stayed at Mulberry Homestays?
          </p>
          <Link to="/feedback" className="btn-stone-outline">
            Leave a Review
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {visibleReviews.map((rev) => (
            <div className="col-md-4" key={rev.id}>
              <article
                className="p-4 rounded border bg-paper h-100 d-flex flex-column justify-content-between"
                style={{ borderColor: "var(--line)" }}
              >
                <div>
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <StarRow rating={rev.overall_rating} />
                    {rev.is_verified_stay && (
                      <span
                        className="x-small fw-semibold text-accent d-inline-flex align-items-center gap-1"
                        title="Verified completed reservation"
                      >
                        <ShieldCheck size={13} aria-hidden="true" /> Verified Stay
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif fs-5 text-ink mb-2">{rev.review_title}</h3>
                  <p className="small text-secondary-stone mb-3" style={{ lineHeight: 1.65 }}>
                    &ldquo;{rev.review_text}&rdquo;
                  </p>
                </div>

                <div>
                  {rev.management_response && (
                    <div
                      className="p-3 rounded mb-3 x-small"
                      style={{ backgroundColor: "var(--bg-linen)", borderLeft: "3px solid var(--accent)" }}
                    >
                      <div className="fw-bold text-ink mb-1 d-inline-flex align-items-center gap-1">
                        <MessageCircle size={12} className="text-accent" aria-hidden="true" /> Response from Mulberry Homestays
                      </div>
                      <div className="text-secondary-stone">{rev.management_response}</div>
                    </div>
                  )}

                  <div className="pt-2 border-top d-flex justify-content-between align-items-center x-small text-muted-stone" style={{ borderColor: "var(--line)" }}>
                    <strong className="text-ink">{rev.display_name}</strong>
                    <span>
                      {new Date(rev.published_at || rev.created_at).toLocaleDateString("en-IN", {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
