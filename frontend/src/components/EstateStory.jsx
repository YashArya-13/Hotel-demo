import React from "react";
import { Compass, Sparkles, Feather, Trees } from "lucide-react";

export default function EstateStory() {
  return (
    <section className="estate-story-section section-padding" id="about">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <div className="story-image-composition">
              <div className="story-img-main">
                <img 
                  src="https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop&q=80" 
                  alt="Mulberry Resort Architecture" 
                  className="img-fluid rounded-0 shadow-luxury"
                />
              </div>
              <div className="story-badge-floating">
                <div className="crest-emblem">M</div>
                <div className="crest-text">
                  <strong>EST. 2024</strong>
                  <span>RAMNAGAR · UTTARAKHAND</span>
                </div>
              </div>
              <div className="story-img-secondary d-none d-md-block">
                <img 
                  src="https://images.unsplash.com/photo-1540541338287-41700207dee6?w=600&auto=format&fit=crop&q=80" 
                  alt="Resort Pool and Courtyard" 
                  className="img-fluid rounded-0 shadow-luxury"
                />
              </div>
            </div>
          </div>

          <div className="col-lg-6 ps-lg-5">
            <div className="section-label-luxury">
              <span className="label-line"></span>
              THE MULBERRY HERITAGE
            </div>
            <h2 className="section-headline-serif">
              Rooted in Kumaon.<br />
              <em>Elevated by Pure Luxury.</em>
            </h2>
            <p className="lead-luxury mt-4">
              Set amid the whispering sal forests and rolling orchard hills of Bailpokhra, Mulberry Hotel & Private Reserve is a secluded haven designed for those who seek solace without parting with supreme comfort.
            </p>
            <p className="text-muted-luxury mb-4">
              Here, the timeless architectural elegance of the Himalayan foothills harmonizes with discreet 24/7 butler service, private plunge pools, and curated wilderness expeditions into world-famous Jim Corbett National Park. Every stone, teak beam, and starlit courtyard reflects an unwavering dedication to tranquility and grace.
            </p>

            <div className="row g-4 pt-3 story-highlights">
              <div className="col-sm-6">
                <div className="highlight-item">
                  <div className="icon-wrapper">
                    <Trees size={22} />
                  </div>
                  <h5>10-Acre Private Forest</h5>
                  <p>Unspoiled forest reserve alive with native birds and tranquil orchards.</p>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="highlight-item">
                  <div className="icon-wrapper">
                    <Sparkles size={22} />
                  </div>
                  <h5>Bespoke Butler Service</h5>
                  <p>Attentive, intuitive care tailored to every nuanced whim of your stay.</p>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="highlight-item">
                  <div className="icon-wrapper">
                    <Feather size={22} />
                  </div>
                  <h5>Organic Gastronomy</h5>
                  <p>Produce harvested each morning from local Kumaoni organic growers.</p>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="highlight-item">
                  <div className="icon-wrapper">
                    <Compass size={22} />
                  </div>
                  <h5>Private Corbett Safaris</h5>
                  <p>Exclusive 4x4 jungle permits accompanied by veteran naturalists.</p>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 d-flex align-items-center gap-4">
              <a href="#suites" className="btn btn-luxury-outline">
                Explore Sanctuaries
              </a>
              <div className="signature-wrap">
                <span className="signature-font">The Mulberry Estate</span>
              </div>
            </div>
          </div>
        </div>

        {/* Counter band */}
        <div className="luxury-stats-band mt-5">
          <div className="row text-center g-4">
            <div className="col-6 col-md-3 stat-border">
              <div className="stat-number">10+</div>
              <div className="stat-label">Acres of Private Reserve</div>
            </div>
            <div className="col-6 col-md-3 stat-border">
              <div className="stat-number">24/7</div>
              <div className="stat-label">Dedicated Butler Attention</div>
            </div>
            <div className="col-6 col-md-3 stat-border">
              <div className="stat-number">100%</div>
              <div className="stat-label">Farm-to-Table Freshness</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="stat-number">4.9 / 5</div>
              <div className="stat-label">Discerning Guest Rating</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
