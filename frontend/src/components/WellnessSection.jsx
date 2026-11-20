import React from "react";
import { Droplet, Sun, Wind, Heart, Sparkles } from "lucide-react";

export default function WellnessSection() {
  const treatments = [
    {
      title: "Ayurvedic Abhyanga Ritual",
      duration: "90 Minutes",
      desc: "Full-body synchronization massage with warm medicated herbal oils to release toxins and harmonize vital energy channels.",
    },
    {
      title: "Himalayan Cedar Stone Therapy",
      duration: "75 Minutes",
      desc: "Polished river stones and sacred cedarwood oil applied along energy meridians to relieve deep muscular tension.",
    },
    {
      title: "Shirodhara Serenity Flow",
      duration: "60 Minutes",
      desc: "A meditative, rhythmic stream of warm herbal oil over the forehead to still mental chatter and awaken deep tranquility.",
    },
  ];

  return (
    <section className="wellness-section section-padding" id="wellness">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <div className="section-label-luxury">
              <span className="label-line"></span>
              SOMA WELLNESS & SPA
            </div>
            <h2 className="section-headline-serif">
              Reawaken Stillness.<br />
              <em>Heal in Nature's Embrace.</em>
            </h2>
            <p className="lead-luxury mt-3">
              Surrender to holistic well-being where ancient Vedic healing wisdom meets the pure, invigorating air of the Himalayan foothills.
            </p>
            <p className="text-muted-luxury mb-4">
              At Soma Spa, each bespoke ritual is prescribed by our resident Ayurvedic Vaidya, utilizing hand-crushed mountain botanicals, warm stone therapies, and meditation by the sacred sound of running forest waters.
            </p>

            <div className="treatments-list">
              {treatments.map((t, idx) => (
                <div key={idx} className="treatment-card">
                  <div className="d-flex justify-content-between align-items-baseline mb-1">
                    <h5 className="treatment-title">{t.title}</h5>
                    <span className="treatment-duration">{t.duration}</span>
                  </div>
                  <p className="treatment-desc">{t.desc}</p>
                </div>
              ))}
            </div>

            <div className="wellness-perks-row mt-4">
              <div className="perk">
                <Sun size={18} className="gold-text" />
                <span>Morning Forest Yoga</span>
              </div>
              <div className="perk">
                <Droplet size={18} className="gold-text" />
                <span>Heated Forest Plunge</span>
              </div>
              <div className="perk">
                <Wind size={18} className="gold-text" />
                <span>Pranayama Pavilion</span>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="wellness-visual-wrap">
              <div className="wellness-img-box">
                <img 
                  src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=1000&auto=format&fit=crop&q=80" 
                  alt="Spa Rejuvenation Sanctuary" 
                  className="img-fluid rounded-0 shadow-luxury"
                />
              </div>
              <div className="wellness-floating-card">
                <Sparkles size={24} className="gold-text mb-2" />
                <h5 className="font-serif text-white mb-1">Heated Forest Infinity Pool</h5>
                <p className="small text-muted-luxury mb-0">Overlooking the sal canopy with starlit night swimming.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
