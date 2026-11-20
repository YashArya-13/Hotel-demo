import React from "react";
import { Star, Quote } from "lucide-react";

export default function ReviewsSection() {
  const reviews = [
    {
      guest: "Vikram & Radhika Singhania",
      city: "New Delhi",
      rating: 5,
      date: "Stayed October 2024 · Executive Forest Suite",
      quote:
        "Mulberry represents the gold standard of jungle hospitality in India. The seclusion of Bailpokhra combined with the discreet butler service and culinary brilliance at The Kumaon Terrace was sheer perfection.",
    },
    {
      guest: "Alexander Wright",
      city: "London, UK",
      rating: 5,
      date: "Stayed December 2024 · Mulberry Family Villa",
      quote:
        "Having stayed at luxury lodges across Africa and Asia, Mulberry stands shoulder to shoulder with the best. The safari arrangements into Corbett were flawless, and returning to the starlit bonfire was magical.",
    },
    {
      guest: "Meera & Siddharth Mehta",
      city: "Mumbai",
      rating: 5,
      date: "Stayed January 2025 · Deluxe Garden Room",
      quote:
        "The architecture is breathtaking. Every detail—from the cedarwood aroma in the suites to the Ayurvedic spa therapies—speaks to unhurried, thoughtful luxury. We cannot wait to return.",
    },
  ];

  return (
    <section className="reviews-section section-padding" id="reviews">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <div className="section-label-luxury justify-content-center">
            <span className="label-line"></span>
            GUEST ACCOLADES & PRESTIGE
            <span className="label-line"></span>
          </div>
          <h2 className="section-headline-serif">
            Treasured Memories,<br />
            <em>Penned by Discerning Travelers.</em>
          </h2>
          <div className="d-flex justify-content-center align-items-center gap-2 mt-3">
            <div className="d-flex text-warning">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={18} fill="#DFBA73" color="#DFBA73" />
              ))}
            </div>
            <span className="gold-text font-serif ms-2 fs-5">4.9 / 5.0</span>
            <span className="text-muted-luxury small ms-1">· Exceptional Luxury Rating</span>
          </div>
        </div>

        <div className="row g-4">
          {reviews.map((rev, idx) => (
            <div key={idx} className="col-lg-4 col-md-6">
              <div className="review-card">
                <Quote size={32} className="gold-text opacity-50 mb-3" />
                <div className="d-flex text-warning mb-3">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} size={15} fill="#DFBA73" color="#DFBA73" />
                  ))}
                </div>
                <p className="review-quote">“{rev.quote}”</p>
                <div className="review-footer">
                  <div className="guest-name">{rev.guest}</div>
                  <div className="guest-meta">{rev.city} · {rev.date}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
