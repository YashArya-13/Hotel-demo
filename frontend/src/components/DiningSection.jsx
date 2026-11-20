import React from "react";
import { Utensils, Wine, Moon, Award } from "lucide-react";

export default function DiningSection() {
  const venues = [
    {
      title: "The Kumaon Terrace",
      subtitle: "FINE DINING & REGIONAL ELEVATION",
      description: "Alfresco starlit dining overlooking the candlelit forest garden. Featuring heirloom Pahadi delicacies, slow-cooked royal gravies, and modern continental gastronomy.",
      timing: "Breakfast 7:30 AM · Dinner 7:00 PM – 11:00 PM",
      image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&auto=format&fit=crop&q=80",
      icon: Utensils,
      tag: "SIGNATURE RESTAURANT",
    },
    {
      title: "The Orchard Bar & Lounge",
      subtitle: "ARTISANAL COCKTAILS & SINGLE MALTS",
      description: "An intimate fireside sanctuary serving rare Highland malts, vintage wines, and bespoke cocktails infused with wild rhododendron, pine, and mountain thyme.",
      timing: "Open Daily 1:00 PM – Midnight",
      image: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1000&auto=format&fit=crop&q=80",
      icon: Wine,
      tag: "CELLAR & SPIRITS",
    },
    {
      title: "Starlit Forest Barbecue",
      subtitle: "PRIVATE IN-VILLA CHEF EXPERIENCE",
      description: "A private candlelit dining table arranged in your secluded lawn or forest deck, complete with your personal master chef preparing live grills under the Himalayan stars.",
      timing: "By Prior VIP Reservation",
      image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000&auto=format&fit=crop&q=80",
      icon: Moon,
      tag: "BESPOKE CULINARY",
    },
  ];

  return (
    <section className="dining-section section-padding" id="dining">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <div className="section-label-luxury justify-content-center">
            <span className="label-line"></span>
            GASTRONOMY AT MULBERRY
            <span className="label-line"></span>
          </div>
          <h2 className="section-headline-serif">
            A Symphony of Flavour,<br />
            <em>Crafted for the Discerning.</em>
          </h2>
          <p className="text-muted-luxury mt-3">
            Every culinary creation at Mulberry celebrates the bounty of the Kumaon hills, transformed by master chefs into an unforgettable epicurean voyage.
          </p>
        </div>

        <div className="row g-4">
          {venues.map((venue, index) => {
            const Icon = venue.icon;
            return (
              <div key={index} className="col-lg-4 col-md-6">
                <div className="dining-card">
                  <div className="dining-image-wrap">
                    <img src={venue.image} alt={venue.title} className="dining-img" />
                    <span className="dining-tag">{venue.tag}</span>
                  </div>
                  <div className="dining-content">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <Icon size={16} className="gold-text" />
                      <span className="dining-subtitle">{venue.subtitle}</span>
                    </div>
                    <h3 className="dining-title">{venue.title}</h3>
                    <p className="dining-desc">{venue.description}</p>
                    <div className="dining-timing">
                      <small>{venue.timing}</small>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Chef's highlight banner */}
        <div className="chef-highlight-banner mt-5">
          <div className="row align-items-center">
            <div className="col-lg-8">
              <div className="d-flex align-items-center gap-3">
                <div className="award-badge">
                  <Award size={28} className="gold-text" />
                </div>
                <div>
                  <h4 className="mb-1 text-white font-serif">100% Farm-To-Table Commitment</h4>
                  <p className="mb-0 text-muted-luxury small">
                    Every dish is crafted using organic herbs, slow-churned mountain butter, and heritage grains sourced within a 30-kilometer radius of Bailpokhra.
                  </p>
                </div>
              </div>
            </div>
            <div className="col-lg-4 text-lg-end mt-3 mt-lg-0">
              <a href="#reservation" className="btn btn-luxury-gold">
                Enquire for Private Dining
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
