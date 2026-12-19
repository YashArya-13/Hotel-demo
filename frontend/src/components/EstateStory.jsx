import React from "react";
import { getCardImageProps } from "../utils/responsiveImage";

export default function EstateStory() {
  const highlights = [
    { value: "10 Rooms", label: "From ₹800 to ₹7,000" },
    { value: "Self Kitchen", label: "In 1 & 2 BHK Suites" },
    { value: "Indoor Pool", label: "On-Demand Access" },
    { value: "15 Mins", label: "To Corbett Gates" },
  ];

  return (
    <section className="section-pad bg-linen" id="about">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <div className="row g-3">
              <div className="col-12">
                <div className="rounded overflow-hidden border" style={{ borderColor: "var(--line)", aspectRatio: "16 / 10" }}>
                  <img
                    {...getCardImageProps(
                      "/images/homestay-exterior.webp",
                      "(max-width: 991px) 92vw, 540px"
                    )}
                    alt="Mulberry Homestay exterior and terraced lawn in Bailpokhra, Ramnagar"
                    width="1600"
                    height="899"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
              <div className="col-6">
                <div className="rounded overflow-hidden border" style={{ borderColor: "var(--line)", aspectRatio: "4 / 3" }}>
                  <img
                    {...getCardImageProps(
                      "/images/swimming-pool.webp",
                      "(max-width: 991px) 45vw, 260px"
                    )}
                    alt="Mulberry Homestay indoor swimming pool in Bailpokhra"
                    width="1024"
                    height="767"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
              <div className="col-6">
                <div className="rounded overflow-hidden border" style={{ borderColor: "var(--line)", aspectRatio: "4 / 3" }}>
                  <img
                    {...getCardImageProps(
                      "/images/dining-terrace.webp",
                      "(max-width: 991px) 45vw, 260px"
                    )}
                    alt="Fairy-lit veranda dining terrace at Mulberry Homestay"
                    width="1024"
                    height="767"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-6 ps-lg-5">
            <span className="eyebrow-label">Welcome to Mulberry Homestay</span>
            <h2 className="editorial-heading mb-4">
              Warm Family Stays in the <em>Foothills of Kumaon.</em>
            </h2>
            <p className="text-secondary-stone mb-3">
              Set in peaceful Bailpokhra near Jim Corbett National Park, Mulberry Homestay offers everything from budget solo sharing beds to full 1 BHK and 2 BHK family suites with private Guests Self Kitchens.
            </p>
            <p className="text-secondary-stone mb-4">
              Enjoy gated courtyard parking, high-speed Wi-Fi, an indoor swimming pool, home-style Monday-to-Sunday meals, and spacious celebration &amp; conference halls.
            </p>

            <div className="row g-4 pt-3 border-top" style={{ borderColor: "var(--line)" }}>
              {highlights.map((item) => (
                <div className="col-6 col-sm-3" key={item.label}>
                  <div className="font-serif fs-4 text-ink lh-1">{item.value}</div>
                  <div className="x-small text-muted-stone mt-1">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
