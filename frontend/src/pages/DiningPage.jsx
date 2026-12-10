import React from "react";
import { Utensils, Coffee, Flame, ArrowRight, Sun, Droplet, Wind } from "lucide-react";
import { Link } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";

export default function DiningPage() {
  const venues = [
    {
      title: "The Kumaon Terrace",
      subtitle: "Regional & Homestyle Dining",
      description:
        "Freshly cooked Pahadi dishes, comforting North Indian curries, and continental breakfasts overlooking the lawn.",
      timing: "Breakfast 7:30 AM – 10:30 AM · Dinner 7:30 PM – 10:30 PM",
      image: "/images/hotel-exterior.jpg",
      icon: Utensils,
    },
    {
      title: "In-House Modular Kitchen",
      subtitle: "Hygienic Fresh Prep",
      description:
        "Purified water systems, granite prep counters, and bespoke vegetarian, Jain, or family meals prepared fresh to order.",
      timing: "Open Daily · Room Service & Custom Requests",
      image: "/images/hotel-kitchen.jpg",
      icon: Coffee,
    },
    {
      title: "Evening Lawn & Bonfire",
      subtitle: "Dusk Tea & Warmth",
      description:
        "Unwind outdoors on the lush front lawn with hot masala chai, crispy pakoras, and evening campfire warmth.",
      timing: "High Tea 5:00 PM · Bonfire 7:30 PM",
      image: "/images/suite-classic.jpg",
      icon: Flame,
    },
  ];

  const rhythms = [
    { icon: Sun, title: "Morning Sunlight & Yoga", desc: "Start gently with Ramnagar fresh air on the open front lawn." },
    { icon: Droplet, title: "Pre-Safari Breakfast Hampers", desc: "Freshly packed breakfast boxes ready by 5:30 AM for dawn safari departures." },
    { icon: Wind, title: "Custom Family Menus", desc: "Speak with our kitchen hosts for tailored children's or dietary meal requests." },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Dining & Kitchen"
        title="Wholesome Flavours,"
        highlight="Prepared Fresh."
        subtitle="Clean homestyle hospitality, regional Kumaoni cuisine, and open-lawn evenings."
      />

      <section className="section-pad bg-linen">
        <div className="container">
          <div className="row g-4 mb-5">
            {venues.map((v) => {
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
                      <h3 className="font-serif fs-3 mb-2 text-ink">{v.title}</h3>
                      <p className="text-secondary-stone small mb-0 flex-grow-1">{v.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="row g-4 pt-4 border-top" style={{ borderColor: "var(--line)" }}>
            {rhythms.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="col-md-4">
                  <div className="p-4 rounded border bg-paper h-100" style={{ borderColor: "var(--line)" }}>
                    <Icon size={18} className="text-accent mb-2" />
                    <h4 className="font-serif fs-4 text-ink mb-2">{item.title}</h4>
                    <p className="small text-secondary-stone mb-0">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center mt-5">
            <Link to="/reserve" state={{ message: "[Dining Preference: In-house meals / pre-safari breakfast box]" }} className="btn-espresso">
              Reserve Stay with Dining Notes <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
