import React, { useEffect, useState } from "react";
import { MapPin, Clock, Compass, Check, ArrowRight, Sparkles, Navigation } from "lucide-react";
import { SERVICE_CATALOG, fetchServices, HOTEL_INFO } from "../services/hotelService";
import { trackEvent } from "../utils/analytics";
import { useCurrency } from "../context/CurrencyContext";
import { Link } from "../context/RouterContext";

const SAFARI_ZONES = [
  {
    id: "dhikala",
    name: "Dhikala Zone",
    tag: "Flagship Grasslands",
    highlights: "Ramganga riverbed, wide elephant herds, and royal Bengal tiger sightings across pristine valleys.",
    distance: "18 km · 25 mins",
    sightingRate: 95,
    season: "15 Nov – 15 Jun",
    shifts: "Dawn 5:45 AM · Afternoon 2:30 PM",
    image: "/images/homestay-exterior.webp",
    fauna: ["Bengal Tiger", "Asian Elephant", "Gharial", "Hog Deer"],
  },
  {
    id: "bijrani",
    name: "Bijrani Zone",
    tag: "Dense Sal Canopy",
    highlights: "Mixed forest terrain of serene streams and sunlit sal woods famous for frequent morning sightings.",
    distance: "12 km · 15 mins",
    sightingRate: 92,
    season: "15 Oct – 30 Jun",
    shifts: "Dawn 6:00 AM · Afternoon 2:30 PM",
    image: "/images/hotel-exterior.webp",
    fauna: ["Bengal Tiger", "Leopard", "Spotted Deer", "Hornbill"],
  },
  {
    id: "jhirna",
    name: "Jhirna Zone",
    tag: "Year-Round Sanctuary",
    highlights: "Southern bamboo groves and deciduous ravines open through all seasons with rich wildlife.",
    distance: "16 km · 20 mins",
    sightingRate: 88,
    season: "Open Year-Round",
    shifts: "Dawn 6:00 AM · Afternoon 3:00 PM",
    image: "/images/suite-serene.webp",
    fauna: ["Sloth Bear", "Bengal Tiger", "Wild Boar", "Hornbill"],
  },
  {
    id: "durgadevi",
    name: "Durga Devi Zone",
    tag: "Foothill Ridges",
    highlights: "Hillside trails overlooking Mandal and Ramganga river bends, prized by birdwatchers.",
    distance: "28 km · 38 mins",
    sightingRate: 84,
    season: "15 Nov – 15 Jun",
    shifts: "Dawn 6:00 AM · Afternoon 2:30 PM",
    image: "/images/courtyard-parking.webp",
    fauna: ["Leopard", "Golden Mahseer", "Crested Eagle", "Otter"],
  },
];

const GROUNDS_SPOTS = [
  {
    id: "pool",
    name: "Indoor Swimming Pool & Plunge",
    tag: "Pool Access · ₹150 / Person",
    coords: { x: 24, y: 48 },
    image: "/images/swimming-pool.webp",
    description: "Crystal-clear mosaic indoor swimming pool with shallow children's section, available on demand.",
    hours: "7:00 AM – 8:00 PM",
  },
  {
    id: "kitchen",
    name: "Guests Self Kitchen & Homestyle Prep",
    tag: "Self Kitchen",
    coords: { x: 46, y: 40 },
    image: "/images/hotel-kitchen.webp",
    description: "Modular kitchen included inside Family 1 BHK & 2 BHK stays with stove, purifier, and prep counter.",
    hours: "Included in Family BHK",
  },
  {
    id: "terrace",
    name: "Veranda Fairy-Lit Dining Terrace",
    tag: "Terrace Dining",
    coords: { x: 64, y: 36 },
    image: "/images/dining-terrace.webp",
    description: "Warm string-lit open-air dining terrace serving home-style daily Kumaoni & North Indian dishes.",
    hours: "7:30 AM – 10:30 PM",
  },
  {
    id: "conference",
    name: "Conference Room & Group Lounge",
    tag: "Conference · ₹5,000",
    coords: { x: 78, y: 58 },
    image: "/images/conference-room.webp",
    description: "Dedicated sofa-lounge conference room for meetings, workshops, and group discussions (up to 10 persons).",
    hours: "By Reservation",
  },
  {
    id: "hall",
    name: "Party, Kitty & Birthday Hall",
    tag: "Event Hall",
    coords: { x: 60, y: 56 },
    image: "/images/event-party-hall.webp",
    description: "Spacious indoor hall hosting family gatherings, kitty parties (₹3,000), and birthday setups (₹2,500).",
    hours: "By Reservation",
  },
  {
    id: "parking",
    name: "Paved Courtyard & Gated Parking",
    tag: "On-Site Parking",
    coords: { x: 32, y: 74 },
    image: "/images/courtyard-parking.webp",
    description: "Wide interlocking brick driveway with safe gated parking inside the property.",
    hours: "24/7 Access",
  },
];

const RETREAT_PACKAGES = [
  {
    id: "royal-safari",
    title: "Family 1 BHK + Corbett Getaway",
    nights: "2 Nights / 3 Days",
    price: "₹9,000 + Safari",
    description: "Family Room (1 BHK) at ₹4,500/night with Guests Self Kitchen, parking, and safari gate coordination.",
    image: "/images/suite-deluxe.webp",
    inclusions: ["Family 1 BHK (₹4,500/night)", "Guests Self Kitchen Included", "Pool Access Add-On (₹150/person)"],
  },
  {
    id: "group-villa",
    title: "Large Family 2 BHK Celebration Retreat",
    nights: "2 Nights / 3 Days",
    price: "₹14,000 + Event",
    description: "2-Bedroom Family BHK (₹7,000/night) ideal for reunions, birthdays, and kitty celebrations near Corbett.",
    image: "/images/homestay-exterior.webp",
    inclusions: ["Family 2 BHK (₹7,000/night)", "Up to 6 Guests + Kitchen", "Party / Conference Hall Option"],
  },
  {
    id: "solo-explorer",
    title: "Single Bed Only & Budget Stay",
    nights: "Flexible Stay",
    price: "From ₹800 / night",
    description: "Single bed on sharing basis (₹800/night) for guests who only want a clean bed to sleep, or Basic Room (₹2,000/night).",
    image: "/images/room-twin-sharing.webp",
    inclusions: ["Single Bed Only (₹800/night)", "Reading Desk & High-Speed Wi-Fi", "Ramnagar Station Proximity"],
  },
];

export default function ExperienceHub({ activeTab, onTabChange, onSelectSafari, onSelectPackage, allowedTabs }) {
  const { formatPrice } = useCurrency();
  const [services, setServices] = useState(SERVICE_CATALOG);
  const [activeZone, setActiveZone] = useState(SAFARI_ZONES[0]);
  const [activeSpot, setActiveSpot] = useState(GROUNDS_SPOTS[0]);

  useEffect(() => {
    let active = true;
    fetchServices(SERVICE_CATALOG).then((rows) => {
      if (active) setServices(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const allTabs = [
    { id: "safaris", label: "Corbett Safaris" },
    { id: "grounds", label: "Pool & Property Grounds" },
    { id: "retreats", label: "Packages & Event Rates" },
  ];
  const tabs = allowedTabs ? allTabs.filter((t) => allowedTabs.includes(t.id)) : allTabs;

  return (
    <section className="section-pad bg-linen" id="experiences">
      <div className="container">
        <div className="row align-items-end mb-4">
          <div className="col-lg-6">
            <span className="eyebrow-label">Life at Mulberry</span>
            <h2 className="editorial-heading">
              Crafted Around Stillness &amp; <em>Discovery.</em>
            </h2>
          </div>
          <div className="col-lg-6 mt-3 mt-lg-0 d-flex flex-wrap gap-2 justify-content-lg-end">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => onTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: CORBETT SAFARIS */}
        {activeTab === "safaris" && (
          <div className="soneva-card">
            <div className="row g-0">
              <div className="col-lg-5 overflow-hidden">
                <div className="soneva-split-media">
                  <img src={activeZone.image} alt={activeZone.name} />
                  <span className="soneva-tag">{activeZone.tag}</span>
                </div>
              </div>
              <div className="col-lg-7 p-4 p-md-5 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex flex-wrap gap-2 mb-4">
                    {SAFARI_ZONES.map((zone) => (
                      <button
                        key={zone.id}
                        type="button"
                        className={`pill-tab py-1 px-3 ${activeZone.id === zone.id ? "active" : ""}`}
                        onClick={() => setActiveZone(zone)}
                      >
                        {zone.name}
                      </button>
                    ))}
                  </div>

                  <div className="d-flex justify-content-between align-items-baseline mb-2">
                    <h3 className="font-serif fs-2 mb-0">{activeZone.name}</h3>
                    <span className="small fw-medium text-accent">
                      {activeZone.sightingRate}% Sighting Index
                    </span>
                  </div>
                  <p className="text-secondary-stone small mb-4">{activeZone.highlights}</p>

                  <div className="row g-3 py-3 border-top border-bottom mb-4" style={{ borderColor: "var(--line)" }}>
                    <div className="col-sm-4">
                      <div className="x-small text-muted-stone text-uppercase tracking-wide">Proximity</div>
                      <div className="small fw-medium">{activeZone.distance}</div>
                    </div>
                    <div className="col-sm-4">
                      <div className="x-small text-muted-stone text-uppercase tracking-wide">Open Season</div>
                      <div className="small fw-medium">{activeZone.season}</div>
                    </div>
                    <div className="col-sm-4">
                      <div className="x-small text-muted-stone text-uppercase tracking-wide">Shifts</div>
                      <div className="small fw-medium">{activeZone.shifts}</div>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-2 mb-4">
                    {activeZone.fauna.map((f) => (
                      <span key={f} className="amenity-chip">{f}</span>
                    ))}
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                  <span className="x-small text-muted-stone d-inline-flex align-items-center gap-1">
                    <Compass size={13} className="text-accent" /> Advance permit &amp; jeep arrangement via concierge
                  </span>
                  <button
                    type="button"
                    className="btn-espresso"
                    onClick={() => onSelectSafari && onSelectSafari(activeZone.name)}
                  >
                    Request Safari Permit <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ESTATE GROUNDS & POOL */}
        {activeTab === "grounds" && (
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-7">
              <div className="map-canvas-box">
                <img src="/images/homestay-exterior.webp" alt="Mulberry Homestay Grounds" />
                {GROUNDS_SPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    className={`map-hotspot-btn ${activeSpot.id === spot.id ? "active" : ""}`}
                    style={{ left: `${spot.coords.x}%`, top: `${spot.coords.y}%` }}
                    onClick={() => setActiveSpot(spot)}
                    aria-label={spot.name}
                    title={spot.name}
                  >
                    <MapPin size={14} />
                  </button>
                ))}
              </div>
            </div>

            <div className="col-lg-5">
              <div className="soneva-card h-100 d-flex flex-column">
                <div className="soneva-media">
                  <img src={activeSpot.image} alt={activeSpot.name} />
                  <span className="soneva-tag">{activeSpot.tag}</span>
                </div>
                <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                  <div>
                    <h3 className="font-serif fs-2 mb-2">{activeSpot.name}</h3>
                    <p className="text-secondary-stone small mb-4">{activeSpot.description}</p>
                  </div>
                  <div>
                    <div className="d-flex justify-content-between align-items-center pt-3 border-top mb-3 x-small text-muted-stone" style={{ borderColor: "var(--line)" }}>
                      <span className="d-inline-flex align-items-center gap-1">
                        <Clock size={13} className="text-accent" /> {activeSpot.hours}
                      </span>
                      <span>Click map pins to preview spaces</span>
                    </div>
                    <div className="d-flex flex-column gap-2">
                      <Link to="/reserve" className="btn-espresso w-100">
                        Reserve Your Stay <ArrowRight size={14} />
                      </Link>
                      <a
                        href={HOTEL_INFO.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-stone-outline w-100 justify-content-center"
                        onClick={() =>
                          trackEvent("directions_click", {
                            source_section: "experience_grounds",
                            destination: "Mulberry Homestay",
                          })
                        }
                      >
                        <Navigation size={14} /> Open Exact Pin on Google Maps
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PACKAGES & EVENT RATES */}
        {activeTab === "retreats" && (
          <div className="d-flex flex-column gap-4">
            <div className="row g-4">
              {RETREAT_PACKAGES.map((pkg) => (
                <div key={pkg.id} className="col-lg-4 col-md-6">
                  <div className="soneva-card h-100 d-flex flex-column">
                    <div className="soneva-media">
                      <img src={pkg.image} alt={pkg.title} loading="lazy" />
                      <span className="soneva-tag">{pkg.nights}</span>
                    </div>
                    <div className="p-4 d-flex flex-column flex-grow-1">
                      <h3 className="font-serif fs-3 mb-1">{pkg.title}</h3>
                      <div className="mb-3">
                        <strong className="font-serif fs-4 text-ink">{pkg.price}</strong>
                      </div>
                      <p className="text-secondary-stone small mb-3">{pkg.description}</p>
                      <ul className="list-unstyled d-flex flex-column gap-1 mb-4 flex-grow-1">
                        {pkg.inclusions.map((inc) => (
                          <li key={inc} className="x-small text-secondary-stone d-flex align-items-center gap-2">
                            <Check size={13} className="text-accent flex-shrink-0" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        className="btn-stone-outline w-100 mt-auto"
                        onClick={() => onSelectPackage && onSelectPackage(pkg)}
                      >
                        Inquire Package <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded border bg-paper" style={{ borderColor: "var(--line)" }}>
              <div className="x-small text-uppercase tracking-wide text-accent fw-semibold mb-3">
                <Sparkles size={13} className="me-1" /> Official Services &amp; Facility Add-On Rates
              </div>
              <div className="row g-3">
                {services.map((svc) => (
                  <div key={svc.id} className="col-sm-6 col-lg-4">
                    <div className="d-flex justify-content-between align-items-center p-2 border-bottom" style={{ borderColor: "var(--line)" }}>
                      <div>
                        <div className="small fw-medium text-ink">{svc.name}</div>
                        <div className="x-small text-muted-stone">{svc.detail}</div>
                      </div>
                      <strong className="font-serif fs-5 text-ink text-nowrap ms-2">
                        {formatPrice(svc.price)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
