import React, { useState } from "react";
import { ArrowDown, Calendar, Users, MapPin, Sparkles, Shield, Compass, BedDouble } from "lucide-react";

export default function Hero({ rooms, onQuickFilter }) {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(tomorrow);
  const [selectedRoom, setSelectedRoom] = useState("");
  const [guests, setGuests] = useState(2);

  function handleQuickReserve(e) {
    e.preventDefault();
    if (onQuickFilter) {
      onQuickFilter({
        check_in: checkIn,
        check_out: checkOut,
        room_type: selectedRoom,
        guests: Number(guests),
      });
    }
    const el = document.getElementById("reservation");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section className="luxury-hero" id="home">
      {/* Cinematic Background Layer */}
      <div className="luxury-hero-bg"></div>
      <div className="luxury-hero-vignette"></div>

      <div className="container position-relative hero-main-container">
        <div className="row justify-content-center text-center">
          <div className="col-xl-10">
            {/* Royal Eyebrow */}
            <div className="hero-eyebrow">
              <span className="eyebrow-accent"></span>
              EST. 2024 · BAILPOKHRA · RAMNAGAR · JIM CORBETT
              <span className="eyebrow-accent"></span>
            </div>

            {/* Majestic Headline */}
            <h1 className="hero-title">
              Where Wild Luxury<br />
              <em>Meets Timeless Grace.</em>
            </h1>

            <p className="hero-description mx-auto">
              An exclusive 5-star forest sanctuary at the foothills of Corbett. Experience private plunge pools, starlit Kumaoni gastronomy, and bespoke wildlife expeditions in supreme seclusion.
            </p>

            <div className="hero-actions d-flex justify-content-center gap-3 mt-4">
              <a href="#reservation" className="btn btn-luxury-gold btn-lg">
                Reserve Your Stay
              </a>
              <a href="#about" className="btn btn-luxury-outline-light btn-lg">
                Discover The Reserve <ArrowDown size={16} className="ms-2" />
              </a>
            </div>
          </div>
        </div>

        {/* Floating Luxury Availability Bar */}
        <div className="hero-floating-bar-wrap">
          <form className="hero-floating-bar shadow-luxury" onSubmit={handleQuickReserve}>
            <div className="row g-2 align-items-center">
              {/* Check-In */}
              <div className="col-12 col-md-6 col-lg-3">
                <div className="floating-field">
                  <label>
                    <Calendar size={14} className="gold-text me-1" />
                    CHECK-IN
                  </label>
                  <input
                    type="date"
                    min={today}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Check-Out */}
              <div className="col-12 col-md-6 col-lg-3">
                <div className="floating-field">
                  <label>
                    <Calendar size={14} className="gold-text me-1" />
                    CHECK-OUT
                  </label>
                  <input
                    type="date"
                    min={checkIn || today}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Room Selection */}
              <div className="col-12 col-md-6 col-lg-3">
                <div className="floating-field">
                  <label>
                    <BedDouble size={14} className="gold-text me-1" />
                    SANCTUARY SUITE
                  </label>
                  <select
                    value={selectedRoom}
                    onChange={(e) => setSelectedRoom(e.target.value)}
                  >
                    <option value="">Any Suite / Villa</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} · ₹{Number(r.price_per_night).toLocaleString("en-IN")}/n
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Guests & Submit */}
              <div className="col-12 col-md-6 col-lg-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="floating-field flex-grow-1">
                    <label>
                      <Users size={14} className="gold-text me-1" />
                      GUESTS
                    </label>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Guest" : "Guests"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-luxury-gold floating-submit-btn">
                    Check
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* 4 Luxury Badges */}
        <div className="hero-credentials-row d-none d-md-flex justify-content-center align-items-center gap-5 mt-5">
          <div className="cred-badge">
            <Sparkles size={16} className="gold-text" />
            <span>5-Star Luxury Resort</span>
          </div>
          <div className="cred-badge">
            <Compass size={16} className="gold-text" />
            <span>10-Acre Forest Reserve</span>
          </div>
          <div className="cred-badge">
            <Shield size={16} className="gold-text" />
            <span>24/7 Dedicated Butler Care</span>
          </div>
          <div className="cred-badge">
            <MapPin size={16} className="gold-text" />
            <span>Bailpokhra · Ramnagar, UK</span>
          </div>
        </div>
      </div>
    </section>
  );
}
