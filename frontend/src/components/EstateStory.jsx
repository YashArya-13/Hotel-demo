import React from "react";

export default function EstateStory() {
  const highlights = [
    { value: "10 Acres", label: "Bailpokhra Grounds" },
    { value: "15 Mins", label: "To Corbett Gates" },
    { value: "4 Suites", label: "Quiet Chambers" },
    { value: "4.9 / 5", label: "Guest Rating" },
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
                    src="/images/hotel-exterior.jpg"
                    alt="Mulberry Hotel Architecture and Lawn"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                  />
                </div>
              </div>
              <div className="col-6">
                <div className="rounded overflow-hidden border" style={{ borderColor: "var(--line)", aspectRatio: "16 / 10" }}>
                  <img
                    src="/images/suite-serene.jpg"
                    alt="Mulberry Hotel Sanctuary Suite"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                  />
                </div>
              </div>
              <div className="col-6">
                <div className="rounded overflow-hidden border" style={{ borderColor: "var(--line)", aspectRatio: "16 / 10" }}>
                  <img
                    src="/images/hotel-kitchen.jpg"
                    alt="Mulberry Hotel Kitchen"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-6 ps-lg-5">
            <span className="eyebrow-label">Our Story</span>
            <h2 className="editorial-heading mb-4">
              Unhurried Hospitality in the <em>Foothills of Kumaon.</em>
            </h2>
            <p className="text-secondary-stone mb-3">
              Set amid open green lawns and quiet trees in Bailpokhra, Mulberry Hotel &amp; Private Reserve blends clean contemporary comfort with genuine mountain warmth.
            </p>
            <p className="text-secondary-stone mb-4">
              Wake early for 4x4 safaris into Dhikala and Bijrani, return to freshly prepared home-cooked meals from our modular kitchen, and spend unhurried evenings out on the lawn.
            </p>

            <div className="row g-4 pt-3 border-top" style={{ borderColor: "var(--line)" }}>
              {highlights.map((item) => (
                <div className="col-6 col-sm-3" key={item.label}>
                  <div className="font-serif fs-3 text-ink lh-1">{item.value}</div>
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
