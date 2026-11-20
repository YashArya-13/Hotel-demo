import React, { useState } from "react";
import { MapPin, Sparkles, Clock, Compass, ArrowRight } from "lucide-react";

export default function EstateMap() {
  const hotspots = [
    {
      id: "villas",
      name: "Private Forest Villas & Plunge Pools",
      tag: "SECLUDED ACCOMMODATIONS",
      coords: { x: 28, y: 35 },
      image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop&q=80",
      description: "Nestled beneath the dense canopy of ancient sal trees, each private villa features individual temperature-controlled plunge pools and personal butler pantries.",
      hours: "24/7 Butler Access",
      perk: "Private Garden & Plunge Pool",
    },
    {
      id: "terrace",
      name: "The Kumaon Terrace & Bar",
      tag: "FINE DINING PAVILION",
      coords: { x: 52, y: 48 },
      image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80",
      description: "Our signature multi-tiered starlit dining deck celebrating regional heirloom Uttarakhand gastronomy, single-malt pairings, and candlelit courtyard dinners.",
      hours: "7:00 AM – 11:30 PM",
      perk: "Alfresco Forest View",
    },
    {
      id: "pool",
      name: "Forest-Facing Heated Infinity Pool",
      tag: "HYDROTHERAPY & LEISURE",
      coords: { x: 68, y: 32 },
      image: "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800&auto=format&fit=crop&q=80",
      description: "A 35-meter heated emerald pool hovering directly over the forest edge. Night swim sessions are illuminated by floating bronze lanterns under the Corbett sky.",
      hours: "6:30 AM – 9:30 PM",
      perk: "Heated Year-Round",
    },
    {
      id: "spa",
      name: "Soma Ayurveda Sanctuary",
      tag: "HOLISTIC WELLNESS",
      coords: { x: 78, y: 65 },
      image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&auto=format&fit=crop&q=80",
      description: "Seven private treatment pavilions crafted from local river stone and cedarwood. Features traditional wooden Droni massage tables and an open-air pranayama deck.",
      hours: "8:00 AM – 8:00 PM",
      perk: "Resident Ayurvedic Doctor",
    },
    {
      id: "bonfire",
      name: "Riverside Stargazing & Bonfire Deck",
      tag: "NIGHTLY GATHERING",
      coords: { x: 38, y: 72 },
      image: "https://images.unsplash.com/photo-1526481280693-3bfa7568e0f3?w=800&auto=format&fit=crop&q=80",
      description: "Overlooking the tranquil pebble bends of the stream. Every dusk comes alive with cedarwood fires, acoustic mountain folk melodies, and warm mulled wine.",
      hours: "7:00 PM – 10:30 PM",
      perk: "Telescope Stargazing",
    },
    {
      id: "safari",
      name: "Corbett Safari VIP Departure Gate",
      tag: "WILDLIFE EXPEDITIONS",
      coords: { x: 15, y: 60 },
      image: "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=800&auto=format&fit=crop&q=80",
      description: "Private gate providing fast-track 4x4 open safari vehicle departures into Dhikala, Bijrani, and Jhirna zones with our veteran wildlife naturalists.",
      hours: "Dawn (5:30 AM) & Afternoon (2:30 PM)",
      perk: "Pre-Safari Breakfast Box Included",
    },
  ];

  const [activeSpot, setActiveSpot] = useState(hotspots[0]);

  return (
    <section className="estate-map-section section-padding bg-noir" id="estate-map">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <div className="section-label-luxury justify-content-center">
            <span className="label-line"></span>
            SPATIAL SANCTUARY DISCOVERY
            <span className="label-line"></span>
          </div>
          <h2 className="section-headline-serif text-white">
            10 Pristine Acres.<br />
            <em>Explore The Mulberry Grounds.</em>
          </h2>
          <p className="text-muted-luxury mt-3">
            Click any sanctuary marker on our estate map to preview secluded forest pathways, wellness pavilions, and private dining settings.
          </p>
        </div>

        <div className="row g-4 align-items-center">
          {/* Interactive Map Visual */}
          <div className="col-lg-7">
            <div className="luxury-interactive-map shadow-luxury">
              {/* Stylized Topographic Sanctuary Layout */}
              <div className="map-canvas">
                <img
                  src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1400&auto=format&fit=crop&q=80"
                  alt="Estate Aerial Landscape"
                  className="map-bg-img"
                />
                <div className="map-overlay-tint"></div>

                {/* Hotspot Markers */}
                {hotspots.map((spot) => {
                  const isSelected = activeSpot.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      className={`map-hotspot-pin ${isSelected ? "selected" : ""}`}
                      style={{ top: `${spot.coords.y}%`, left: `${spot.coords.x}%` }}
                      onClick={() => setActiveSpot(spot)}
                      aria-label={spot.name}
                    >
                      <span className="pin-pulse"></span>
                      <span className="pin-core">
                        <MapPin size={14} />
                      </span>
                      <span className="pin-tooltip d-none d-md-block">
                        {spot.name.split(" ")[0]} {spot.name.split(" ")[1]}
                      </span>
                    </button>
                  );
                })}

                <div className="map-legend">
                  <span className="legend-badge">
                    <Compass size={14} className="gold-text me-1" />
                    10-ACRE PRIVATE RESERVE
                  </span>
                </div>
              </div>

              {/* Quick Map Selector Pills */}
              <div className="map-quick-selector d-flex flex-wrap gap-2 p-3">
                {hotspots.map((spot) => (
                  <button
                    key={spot.id}
                    className={`btn-map-pill ${activeSpot.id === spot.id ? "active" : ""}`}
                    onClick={() => setActiveSpot(spot)}
                  >
                    {spot.name.split(" ")[0]} {spot.name.split(" ")[1]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Hotspot Preview Card */}
          <div className="col-lg-5">
            <div className="map-spot-card shadow-luxury">
              <div className="spot-card-img-wrap">
                <img src={activeSpot.image} alt={activeSpot.name} className="spot-card-img" />
                <span className="spot-tag">{activeSpot.tag}</span>
              </div>
              <div className="spot-card-body p-4">
                <div className="d-flex align-items-center gap-2 mb-2 text-muted-luxury small">
                  <Sparkles size={14} className="gold-text" />
                  <span className="gold-text text-uppercase tracking-wider">{activeSpot.perk}</span>
                </div>
                <h3 className="font-serif text-white mb-3 fs-3">{activeSpot.name}</h3>
                <p className="text-muted-luxury small line-height-lg mb-4">{activeSpot.description}</p>
                
                <div className="d-flex justify-content-between align-items-center pt-3 border-top border-secondary border-opacity-25">
                  <div className="d-flex align-items-center gap-2 text-muted-luxury x-small">
                    <Clock size={14} className="gold-text" />
                    <span>{activeSpot.hours}</span>
                  </div>
                  <a href="#reservation" className="btn btn-luxury-gold btn-sm">
                    Inquire Stay <ArrowRight size={14} className="ms-1" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
