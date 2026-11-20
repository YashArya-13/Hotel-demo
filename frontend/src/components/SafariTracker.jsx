import React, { useState } from "react";
import { Compass, Eye, MapPin, Calendar, Clock, ShieldCheck, ArrowRight } from "lucide-react";

export default function SafariTracker({ onSelectSafari }) {
  const zones = [
    {
      id: "dhikala",
      name: "Dhikala Tourism Zone",
      tag: "FLAGSHIP TIGER TERRITORY",
      highlights: "Ramganga riverbed, vast grasslands, herds of wild Asian elephants, and royal Bengal tigers.",
      distance: "18 km · 25 mins from Mulberry",
      sightingRate: "95%",
      season: "Open 15 Nov – 15 Jun",
      shiftTimings: "Dawn: 5:45 AM – 9:30 AM · Afternoon: 2:30 PM – 6:00 PM",
      image: "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=800&auto=format&fit=crop&q=80",
      keyFauna: ["Royal Bengal Tiger", "Asian Elephant", "Gharial Crocodile", "Hog Deer"],
    },
    {
      id: "bijrani",
      name: "Bijrani Tourism Zone",
      tag: "DENSE SAL CANOPY",
      highlights: "Picturesque mixed forest terrain of deep valleys, streams, and dense sal trees renowned for high tiger density.",
      distance: "12 km · 15 mins from Mulberry",
      sightingRate: "92%",
      season: "Open 15 Oct – 30 Jun",
      shiftTimings: "Dawn: 6:00 AM – 9:30 AM · Afternoon: 2:30 PM – 5:30 PM",
      image: "https://images.unsplash.com/photo-1561731216-c3a4d99437d5?w=800&auto=format&fit=crop&q=80",
      keyFauna: ["Bengal Tiger", "Leopard", "Spotted Deer", "Indian Hornbill"],
    },
    {
      id: "jhirna",
      name: "Jhirna Eco-Tourism Zone",
      tag: "YEAR-ROUND SANCTUARY",
      highlights: "Famous open southern zone featuring deciduous bamboo groves, dry forest ravines, and prolific sloth bear sightings.",
      distance: "16 km · 20 mins from Mulberry",
      sightingRate: "88%",
      season: "Open Throughout The Year",
      shiftTimings: "Dawn: 6:00 AM – 9:30 AM · Afternoon: 3:00 PM – 6:00 PM",
      image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80",
      keyFauna: ["Sloth Bear", "Wild Boar", "Bengal Tiger", "Great Hornbill"],
    },
    {
      id: "durgadevi",
      name: "Durga Devi Zone",
      tag: "HIMALAYAN FOOTHILL RIDGES",
      highlights: "Perched along the Mandal and Ramganga river confluences. Famous for rare birds of prey and endangered golden mahseer fish.",
      distance: "28 km · 38 mins from Mulberry",
      sightingRate: "84%",
      season: "Open 15 Nov – 15 Jun",
      shiftTimings: "Dawn: 6:00 AM – 9:30 AM · Afternoon: 2:30 PM – 5:30 PM",
      image: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&auto=format&fit=crop&q=80",
      keyFauna: ["Leopard", "Otter", "Golden Mahseer", "Crested Serpent Eagle"],
    },
  ];

  const [activeZone, setActiveZone] = useState(zones[0]);

  return (
    <section className="safari-tracker-section section-padding bg-surface" id="safari-guide">
      <div className="container">
        <div className="row align-items-end mb-5">
          <div className="col-lg-7">
            <div className="section-label-luxury">
              <span className="label-line"></span>
              JIM CORBETT WILDLIFE INTELLIGENCE
            </div>
            <h2 className="section-headline-serif">
              The Wild Kingdom.<br />
              <em>Interactive Safari Zones Guide.</em>
            </h2>
          </div>
          <div className="col-lg-5 text-lg-end mt-3 mt-lg-0">
            <p className="text-muted-luxury mb-0">
              Corbett National Park spans 520 square kilometers of protected wilderness. Explore the distinct safari zones and coordinate exclusive permits through our VIP concierge desk.
            </p>
          </div>
        </div>

        {/* Zone Navigation Pills */}
        <div className="d-flex flex-wrap gap-2 mb-4">
          {zones.map((zone) => (
            <button
              key={zone.id}
              className={`btn-luxury-pill ${activeZone.id === zone.id ? "active" : ""}`}
              onClick={() => setActiveZone(zone)}
            >
              {zone.name.replace(" Tourism Zone", "").replace(" Eco-", " ")}
            </button>
          ))}
        </div>

        {/* Active Zone Detail Card */}
        <div className="safari-zone-card shadow-luxury">
          <div className="row g-0">
            <div className="col-lg-6">
              <div className="safari-card-image-wrap">
                <img src={activeZone.image} alt={activeZone.name} className="safari-card-img" />
                <div className="safari-img-overlay">
                  <span className="gold-badge">{activeZone.tag}</span>
                  <div className="sighting-meter">
                    <Eye size={15} className="gold-text me-1" />
                    <span>Wildlife Activity Index: <strong>{activeZone.sightingRate}</strong></span>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="safari-card-body p-4 p-md-5">
                <div className="d-flex align-items-center gap-2 text-muted-luxury small mb-2">
                  <MapPin size={15} className="gold-text" />
                  <span>{activeZone.distance}</span>
                </div>
                <h3 className="font-serif fs-2 text-dark mb-3">{activeZone.name}</h3>
                <p className="text-muted line-height-lg mb-4">{activeZone.highlights}</p>

                <div className="safari-meta-grid mb-4">
                  <div className="meta-box">
                    <Calendar size={15} className="gold-text mb-1" />
                    <span className="meta-title">SEASON</span>
                    <span className="meta-val">{activeZone.season}</span>
                  </div>
                  <div className="meta-box">
                    <Clock size={15} className="gold-text mb-1" />
                    <span className="meta-title">SAFARI SHIFTS</span>
                    <span className="meta-val">{activeZone.shiftTimings}</span>
                  </div>
                </div>

                <div className="mb-4">
                  <span className="d-block small text-uppercase tracking-wider fw-bold text-dark mb-2">
                    Key Wildlife Sightings
                  </span>
                  <div className="d-flex flex-wrap gap-2">
                    {activeZone.keyFauna.map((fauna, i) => (
                      <span key={i} className="fauna-tag">
                        {fauna}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="d-flex align-items-center gap-3 pt-3 border-top">
                  <a
                    href="#reservation"
                    className="btn btn-luxury-gold flex-grow-1"
                    onClick={() => {
                      if (onSelectSafari) onSelectSafari(activeZone.name);
                    }}
                  >
                    Request Safari Permit <ArrowRight size={15} className="ms-1" />
                  </a>
                  <span className="text-muted-luxury small d-none d-sm-inline">
                    <ShieldCheck size={16} className="gold-text me-1" />
                    VIP Naturalist Escort
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
