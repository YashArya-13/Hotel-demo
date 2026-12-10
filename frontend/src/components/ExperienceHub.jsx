import React, { useState } from "react";
import { MapPin, Clock, Compass, Check, Utensils, Coffee, Flame, ArrowRight } from "lucide-react";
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
    image: "/images/hotel-exterior.jpg",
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
    image: "/images/hotel-exterior.jpg",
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
    image: "/images/suite-serene.jpg",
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
    image: "/images/suite-deluxe.jpg",
    fauna: ["Leopard", "Golden Mahseer", "Crested Eagle", "Otter"],
  },
];

const GROUNDS_SPOTS = [
  {
    id: "suites",
    name: "Sanctuary Suites & Villas",
    tag: "Accommodations",
    coords: { x: 28, y: 38 },
    image: "/images/suite-serene.jpg",
    description: "Sunlit rooms with soft linens, quiet garden light, and direct access to the front lawn.",
    hours: "24/7 Concierge",
  },
  {
    id: "kitchen",
    name: "In-House Kitchen & Dining",
    tag: "Culinary Heart",
    coords: { x: 52, y: 46 },
    image: "/images/hotel-kitchen.jpg",
    description: "Modern modular kitchen preparing fresh Kumaoni specialties, breakfast hampers, and homestyle meals.",
    hours: "7:30 AM – 10:30 PM",
  },
  {
    id: "lawn",
    name: "Manicured Front Lawn",
    tag: "Open Grounds",
    coords: { x: 68, y: 70 },
    image: "/images/hotel-exterior.jpg",
    description: "Expansive green lawn framed by quiet trees for morning tea, sunlit reading, and dusk bonfires.",
    hours: "Dawn to Dusk",
  },
  {
    id: "deluxe",
    name: "Garden-View Chambers",
    tag: "Deluxe Wing",
    coords: { x: 76, y: 34 },
    image: "/images/suite-deluxe.jpg",
    description: "Warmly appointed double rooms with draped windows, seating chairs, and calm courtyard views.",
    hours: "Check-in 2:00 PM",
  },
];

const DINING_VENUES = [
  {
    title: "The Kumaon Terrace",
    subtitle: "Regional & Homestyle Dining",
    description: "Freshly cooked Pahadi dishes, comforting curries, and continental mornings overlooking the lawn.",
    timing: "Breakfast 7:30 AM · Dinner 7:30 PM",
    image: "/images/hotel-exterior.jpg",
    icon: Utensils,
  },
  {
    title: "In-House Modular Kitchen",
    subtitle: "Hygienic Fresh Prep",
    description: "Purified water systems, granite prep counters, and custom family meal requests prepared fresh to order.",
    timing: "Daily Custom Dining",
    image: "/images/hotel-kitchen.jpg",
    icon: Coffee,
  },
  {
    title: "Evening Lawn & Bonfire",
    subtitle: "Dusk Tea & Warmth",
    description: "Unwind outdoors on the lawn with hot masala chai, fresh snacks, and acoustic campfire evenings.",
    timing: "High Tea 5:00 PM · Bonfire 7:30 PM",
    image: "/images/suite-classic.jpg",
    icon: Flame,
  },
];

const RETREAT_PACKAGES = [
  {
    id: "royal-safari",
    title: "Corbett Wildlife Expedition",
    nights: "3 Nights / 4 Days",
    price: "₹38,500",
    description: "Explore Dhikala & Bijrani with private jeep safaris, suites, and all freshly prepared meals.",
    image: "/images/hotel-exterior.jpg",
    inclusions: ["2 Private 4x4 Jeep Safaris", "Executive Forest Suite", "All Meals & Pre-Safari Boxes"],
  },
  {
    id: "ayurveda-retreat",
    title: "Himalayan Slow Retreat",
    nights: "5 Nights / 6 Days",
    price: "₹62,000",
    description: "Restorative garden mornings, wholesome meals, and peaceful walks along quiet Bailpokhra trails.",
    image: "/images/suite-serene.jpg",
    inclusions: ["Balcony Sanctuary Suite", "Daily Nourishing Meals", "Morning Yoga & Trail Walks"],
  },
  {
    id: "romantic-escape",
    title: "Weekend Family Getaway",
    nights: "2 Nights / 3 Days",
    price: "₹29,000",
    description: "Relaxed Ramnagar stay designed for couples and families seeking calm lawns and personalized care.",
    image: "/images/suite-classic.jpg",
    inclusions: ["Deluxe or Comfort Suite", "Private Lawn Dinner Setup", "Flexible Late Check-Out"],
  },
];

export default function ExperienceHub({ activeTab, onTabChange, onSelectSafari, onSelectPackage, allowedTabs }) {
  const [activeZone, setActiveZone] = useState(SAFARI_ZONES[0]);
  const [activeSpot, setActiveSpot] = useState(GROUNDS_SPOTS[0]);

  const allTabs = [
    { id: "safaris", label: "Corbett Safaris" },
    { id: "grounds", label: "Estate Grounds" },
    { id: "dining", label: "Dining & Kitchen" },
    { id: "retreats", label: "Curated Retreats" },
  ];
  const tabs = allowedTabs ? allTabs.filter((t) => allowedTabs.includes(t.id)) : allTabs;

  return (
    <section className="section-pad bg-linen" id="experiences">
      <div className="container">
        <div className="row align-items-end mb-4">
          <div className="col-lg-7">
            <span className="eyebrow-label">Life at Mulberry</span>
            <h2 className="editorial-heading">
              Crafted Around Stillness &amp; <em>Discovery.</em>
            </h2>
          </div>
          <div className="col-lg-5 mt-3 mt-lg-0 d-flex flex-wrap gap-2 justify-content-lg-end">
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

        {/* TAB 2: ESTATE GROUNDS */}
        {activeTab === "grounds" && (
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-7">
              <div className="map-canvas-box">
                <img src="/images/hotel-exterior.jpg" alt="Mulberry Hotel Grounds" />
                {GROUNDS_SPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    className={`map-hotspot-btn ${activeSpot.id === spot.id ? "active" : ""}`}
                    style={{ left: `${spot.coords.x}%`, top: `${spot.coords.y}%` }}
                    onClick={() => setActiveSpot(spot)}
                    aria-label={spot.name}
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
                      <span>Click map pins to explore</span>
                    </div>
                    <Link to="/reserve" className="btn-espresso w-100">
                      Reserve Your Stay <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DINING & KITCHEN */}
        {activeTab === "dining" && (
          <div className="row g-4">
            {DINING_VENUES.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="col-lg-4 col-md-6">
                  <div className="soneva-card h-100 d-flex flex-column">
                    <div className="soneva-media">
                      <img src={v.image} alt={v.title} loading="lazy" />
                      <span className="soneva-tag">{v.subtitle}</span>
                    </div>
                    <div className="p-4 d-flex flex-column flex-grow-1">
                      <div className="d-flex align-items-center gap-2 x-small text-accent fw-medium mb-2">
                        <Icon size={14} />
                        <span>{v.timing}</span>
                      </div>
                      <h3 className="font-serif fs-3 mb-2">{v.title}</h3>
                      <p className="text-secondary-stone small mb-0 flex-grow-1">{v.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: CURATED RETREATS */}
        {activeTab === "retreats" && (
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
                      <span className="x-small text-muted-stone">From </span>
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
        )}
      </div>
    </section>
  );
}
