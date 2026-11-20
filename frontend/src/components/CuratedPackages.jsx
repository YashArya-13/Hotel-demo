import React from "react";
import { Sparkles, Calendar, Check, ArrowRight, ShieldCheck, Heart } from "lucide-react";

export default function CuratedPackages({ onSelectPackage }) {
  const packages = [
    {
      id: "royal-safari",
      title: "Royal Corbett Wildlife Expedition",
      nights: "3 Nights / 4 Days",
      price: "₹38,500",
      tag: "MOST POPULAR",
      description: "An exhilarating private wilderness expedition crafted for nature enthusiasts and photographers seeking the elusive Bengal tiger.",
      image: "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=800&auto=format&fit=crop&q=80",
      inclusions: [
        "2 Private 4x4 Jeep Safaris into Dhikala / Bijrani with expert naturalist",
        "Executive Forest Suite with private balcony",
        "All gourmet meals at The Kumaon Terrace",
        "Nightly starlit barbecue and acoustic folk music",
        "Complimentary high-speed Wi-Fi and arrival high tea",
      ],
    },
    {
      id: "ayurveda-retreat",
      title: "Himalayan Soma Rejuvenation Retreat",
      nights: "5 Nights / 6 Days",
      price: "₹62,000",
      tag: "WELLNESS & SPA",
      description: "A deeply restorative wellness retreat aligned with ancient Vedic healing principles to detoxify the senses and awaken vitality.",
      image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&auto=format&fit=crop&q=80",
      inclusions: [
        "In-depth pulse consultation with resident Ayurvedic Vaidya",
        "Daily 90-minute therapeutic Abhyanga & Shirodhara treatments",
        "Sunrise riverside yoga and guided pranayama meditation",
        "Sattvic organic wellness diet crafted by executive chef",
        "Access to forest-facing heated infinity hydrotherapy pool",
      ],
    },
    {
      id: "romantic-escape",
      title: "Starlit Romance & Forest Solitude",
      nights: "2 Nights / 3 Days",
      price: "₹29,000",
      tag: "HONEYMOON & CELEBRATION",
      description: "A magical sanctuary for couples celebrating love, featuring candlelit riverbank dining and secluded plunge pool villa luxuries.",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80",
      inclusions: [
        "Private Villa with temperature-controlled plunge pool",
        "Bottle of chilled vintage champagne & gourmet artisanal chocolates",
        "Private 4-course candlelight dinner setup on the riverbank",
        "60-minute couple's Himalayan cedar oil massage at Soma Spa",
        "Complimentary 4:00 PM extended late checkout",
      ],
    },
  ];

  return (
    <section className="curated-packages-section section-padding bg-cream" id="packages">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <div className="section-label-luxury justify-content-center">
            <span className="label-line"></span>
            SIGNATURE RETREATS & PACKAGES
            <span className="label-line"></span>
          </div>
          <h2 className="section-headline-serif">
            Curated Journeys,<br />
            <em>Crafted to Perfection.</em>
          </h2>
          <p className="text-muted-luxury mt-3">
            Immerse yourself in our all-inclusive private retreats designed to seamlessly blend jungle adventures, starlit dining, and restorative wellness.
          </p>
        </div>

        <div className="row g-4">
          {packages.map((pkg) => (
            <div key={pkg.id} className="col-lg-4 col-md-6">
              <div className="package-card h-100 d-flex flex-column shadow-card">
                <div className="package-img-wrap">
                  <img src={pkg.image} alt={pkg.title} className="package-img" />
                  <span className="package-badge">{pkg.tag}</span>
                  <div className="package-nights-pill">
                    <Calendar size={13} className="gold-text me-1" />
                    <span>{pkg.nights}</span>
                  </div>
                </div>

                <div className="package-body p-4 d-flex flex-column flex-grow-1">
                  <div className="d-flex justify-content-between align-items-baseline mb-2">
                    <h3 className="package-title font-serif fs-4 mb-0">{pkg.title}</h3>
                  </div>

                  <div className="package-price-wrap my-2">
                    <span className="from-text">From </span>
                    <strong className="price-num gold-text fs-4 font-serif">{pkg.price}</strong>
                    <span className="per-package text-muted small"> / package</span>
                  </div>

                  <p className="package-desc text-muted small mb-4">{pkg.description}</p>

                  <div className="package-inclusions flex-grow-1 mb-4">
                    <span className="small text-uppercase tracking-wider fw-bold text-dark d-block mb-2">
                      Package Inclusions
                    </span>
                    <ul className="inclusions-list ps-0 mb-0">
                      {pkg.inclusions.map((item, i) => (
                        <li key={i} className="d-flex align-items-start gap-2 small mb-2 text-muted">
                          <Check size={14} className="gold-text flex-shrink-0 mt-1" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    className="btn btn-luxury-gold w-100 mt-auto"
                    onClick={() => onSelectPackage(pkg)}
                  >
                    Select & Reserve Package <ArrowRight size={15} className="ms-2" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
