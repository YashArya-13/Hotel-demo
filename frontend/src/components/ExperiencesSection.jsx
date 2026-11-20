import React from "react";
import { Compass, Camera, Flame, Sun, ArrowUpRight } from "lucide-react";

export default function ExperiencesSection() {
  const experiences = [
    {
      title: "Private Jim Corbett Tiger Safari",
      type: "EXCLUSIVE WILDLIFE",
      desc: "Venture into the heart of India's oldest national park in an open 4x4 bespoke safari vehicle, accompanied by a veteran naturalist tracker to spot royal Bengal tigers, wild elephants, and leopards.",
      image: "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=1000&auto=format&fit=crop&q=80",
      highlight: "Permit Desk Assistance Included",
    },
    {
      title: "Kosi River Sunset Champagne Picnic",
      type: "RIVERFRONT RETREAT",
      desc: "Relax upon bohemian daybeds on the pebble banks of the Kosi River while your butler serves chilled champagne, artisanal canapés, and fresh orchard fruit as the sun paints the Shivalik peaks.",
      image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1000&auto=format&fit=crop&q=80",
      highlight: "Private Butler Setup",
    },
    {
      title: "Starlit Campfire & Kumaoni Melodies",
      type: "CULTURAL EVENINGS",
      desc: "Gather around crackling cedarwood braziers under an unpolluted canopy of stars. Listen to soul-stirring acoustic folk music and local folklore narrated by village elders over mulled mountain wine.",
      image: "https://images.unsplash.com/photo-1526481280693-3bfa7568e0f3?w=1000&auto=format&fit=crop&q=80",
      highlight: "Nightly Fireside Gathering",
    },
  ];

  return (
    <section className="experiences-section section-padding" id="experiences">
      <div className="container">
        <div className="row align-items-end mb-5">
          <div className="col-lg-7">
            <div className="section-label-luxury">
              <span className="label-line"></span>
              CURATED WILDERNESS EXPEDITIONS
            </div>
            <h2 className="section-headline-serif">
              Beyond the Gates.<br />
              <em>Adventures Crafted for the Bold.</em>
            </h2>
          </div>
          <div className="col-lg-5 text-lg-end mt-3 mt-lg-0">
            <p className="text-muted-luxury mb-0">
              From dawn tiger safaris to tranquil starlit riverbanks, let our private expedition concierges tailor an unforgettable journey into the wilderness.
            </p>
          </div>
        </div>

        <div className="row g-4">
          {experiences.map((exp, i) => (
            <div key={i} className="col-lg-4 col-md-6">
              <div className="exp-card">
                <div className="exp-img-wrap">
                  <img src={exp.image} alt={exp.title} className="exp-img" />
                  <span className="exp-type-badge">{exp.type}</span>
                </div>
                <div className="exp-content">
                  <div className="exp-highlight">
                    <Compass size={14} className="gold-text me-1" />
                    <span>{exp.highlight}</span>
                  </div>
                  <h3 className="exp-title">{exp.title}</h3>
                  <p className="exp-desc">{exp.desc}</p>
                  <a href="#reservation" className="exp-link">
                    Request Experience <ArrowUpRight size={16} />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
