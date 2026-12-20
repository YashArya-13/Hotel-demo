import React, { useEffect, useState } from "react";
import { Utensils, ChefHat, Flame, ArrowRight, Sun, Droplet, Calendar } from "lucide-react";
import { WEEKLY_MENU, fetchWeeklyMenu } from "../services/hotelService";
import { Link } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import { getCardImageProps } from "../utils/responsiveImage";

export default function DiningPage() {
  const [weeklyMenu, setWeeklyMenu] = useState(WEEKLY_MENU);

  useEffect(() => {
    let active = true;
    fetchWeeklyMenu(WEEKLY_MENU).then((rows) => {
      if (active) setWeeklyMenu(rows);
    });
    return () => {
      active = false;
    };
  }, []);
  const venues = [
    {
      title: "Veranda & Turf Dining Terrace",
      subtitle: "Evening Fairy-Lit Dining",
      description:
        "Covered outdoor wooden seating over green turf lit with warm string lights — ideal for breakfast, afternoon tea, and family dinners.",
      timing: "Breakfast · Lunch · Dinner Daily",
      image: "/images/dining-terrace.webp",
      icon: Utensils,
    },
    {
      title: "Guests Self Kitchen",
      subtitle: "Modular Kitchen (1 BHK & 2 BHK)",
      description:
        "Equipped with granite prep counters, 3-burner stove, water purifier, and storage — included inside our Family 1 BHK & 2 BHK stays.",
      timing: "24/7 Self-Prep for Family BHK Guests",
      image: "/images/hotel-kitchen.webp",
      icon: ChefHat,
    },
    {
      title: "Banquet, Kitty & Celebration Hall",
      subtitle: "Group & Event Dining",
      description:
        "Spacious indoor dining & gathering hall available for group meals, birthday celebrations, kitty parties, and team retreats.",
      timing: "By Advance Booking",
      image: "/images/event-party-hall.webp",
      icon: Flame,
    },
  ];

  const rhythms = [
    { icon: Sun, title: "Home-Style Daily Meals", desc: "Fresh rotis, seasonal vegetables, and slow-cooked Kumaoni dals served hot each day." },
    { icon: Droplet, title: "Pre-Safari Breakfast Boxes", desc: "Packed tea, parathas, or sandwiches ready before 5:30 AM Corbett departures." },
    { icon: Calendar, title: "Fixed Weekly Comfort Menu", desc: "Thoughtfully varied Monday to Sunday menu featuring local Uttarakhand specialities." },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Dining, Self Kitchen & Menu"
        title="Home-Style Meals &"
        highlight="Guests Self Kitchen."
        subtitle="Enjoy cooked daily Indian & Kumaoni meals or cook your own family favourites in our modular kitchen."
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
                      <img
                        {...getCardImageProps(v.image)}
                        alt={`${v.title} at Mulberry Homestay, Corbett in Bailpokhra, Ramnagar`}
                        loading="lazy"
                        decoding="async"
                      />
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

          {/* Weekly Homestyle Menu Table */}
          <div className="p-4 p-md-5 rounded border bg-paper mb-5" style={{ borderColor: "var(--line)" }}>
            <div className="row align-items-end mb-4">
              <div className="col-lg-8">
                <span className="eyebrow-label">Weekly Homestay Menu</span>
                <h2 className="editorial-heading">
                  Monday to Sunday <em>Home-Style Table.</em>
                </h2>
              </div>
              <div className="col-lg-4 text-lg-end mt-2 mt-lg-0">
                <Link to="/gallery" className="x-small fw-semibold text-accent">
                  View Original Menu Poster →
                </Link>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table align-middle mb-0" style={{ borderColor: "var(--line)" }}>
                <thead>
                  <tr className="x-small text-uppercase tracking-wide text-muted-stone">
                    <th scope="col">Day</th>
                    <th scope="col">Breakfast</th>
                    <th scope="col">Lunch</th>
                    <th scope="col">Dinner</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyMenu.map((row) => (
                    <tr key={row.day} className="small">
                      <td className="fw-semibold text-ink">{row.day}</td>
                      <td className="text-secondary-stone">{row.breakfast}</td>
                      <td className="text-secondary-stone">{row.lunch}</td>
                      <td className="text-secondary-stone">{row.dinner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="row g-4 pt-2">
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
            <Link
              to="/reserve?suite=1"
              state={{ room_type: 1, message: "[Interested in Family Room with Guests Self Kitchen / Home-style meals]" }}
              className="btn-espresso"
            >
              Book Family Suite with Self Kitchen <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
