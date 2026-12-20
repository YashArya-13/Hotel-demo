import React, { useState } from "react";
import { ArrowRight, Calendar, Users, BedDouble } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";
import { Link, useRouter } from "../context/RouterContext";

export default function Hero({ rooms }) {
  const { formatPrice } = useCurrency();
  const { navigate } = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(tomorrow);
  const [selectedRoom, setSelectedRoom] = useState("");
  const [guests, setGuests] = useState(2);

  function handleCheckInChange(value) {
    setCheckIn(value);
    if (checkOut <= value) {
      const next = new Date(new Date(value).getTime() + 86400000).toISOString().slice(0, 10);
      setCheckOut(next);
    }
  }

  function handleQuickReserve(e) {
    e.preventDefault();
    navigate("/reserve", {
      state: {
        check_in: checkIn,
        check_out: checkOut,
        room_type: selectedRoom,
        guests: Number(guests),
      },
    });
  }

  return (
    <section className="hero-canvas" id="home">
      <img
        src="/images/homestay-exterior.webp"
        srcSet="/images/homestay-exterior-1100w.webp 1100w, /images/homestay-exterior.webp 1600w"
        sizes="100vw"
        alt="Mulberry Homestay exterior facade and terraced green lawn in Bailpokhra, Ramnagar near Jim Corbett National Park"
        className="hero-photo"
        width="1600"
        height="899"
        fetchPriority="high"
        decoding="sync"
        loading="eager"
      />
      <div className="hero-gradient" aria-hidden="true"></div>

      <div className="container hero-inner">
        <div className="row">
          <div className="col-lg-8">
            <span className="x-small text-uppercase tracking-wide d-block mb-2" style={{ opacity: 0.85 }}>
              Devi Mandir Road · Bail Pokhra · Ramnagar · Jim Corbett
            </span>

            <h1 className="hero-display">
              Mulberry Homestay, Corbett.<br />
              <em>Family Stays, Pool &amp; Events.</em>
            </h1>

            <p className="hero-lead mb-4">
              Homestay in Bailpokhra, Ramnagar near Jim Corbett National Park — 1 &amp; 2 BHK family suites with self-kitchen, affordable AC/Non-AC rooms, indoor swimming pool &amp; party halls.
            </p>

            <div className="d-flex flex-wrap gap-3">
              <Link to="/reserve" className="btn-hero-light">
                Send Quick Enquiry <ArrowRight size={14} />
              </Link>
              <Link to="/suites" className="btn-hero-ghost">
                Rooms &amp; Event Tariff
              </Link>
            </div>
          </div>
        </div>

        <form className="hero-dock" onSubmit={handleQuickReserve}>
          <div className="row g-2 align-items-center">
            <div className="col-12 col-sm-6 col-lg-3 hero-dock-sep">
              <div className="hero-dock-field">
                <label htmlFor="hero-check-in">
                  <Calendar size={12} aria-hidden="true" /> Check-In
                </label>
                <input
                  id="hero-check-in"
                  type="date"
                  min={today}
                  value={checkIn}
                  onChange={(e) => handleCheckInChange(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3 hero-dock-sep">
              <div className="hero-dock-field">
                <label htmlFor="hero-check-out">
                  <Calendar size={12} aria-hidden="true" /> Check-Out
                </label>
                <input
                  id="hero-check-out"
                  type="date"
                  min={checkIn || today}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3 hero-dock-sep">
              <div className="hero-dock-field">
                <label htmlFor="hero-room-tier">
                  <BedDouble size={12} aria-hidden="true" /> Sanctuary Suite
                </label>
                <select id="hero-room-tier" value={selectedRoom} onChange={(e) => setSelectedRoom(e.target.value)}>
                  <option value="">All Suites &amp; Villas</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} · {formatPrice(r.price_per_night)}/n
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2">
                <div className="hero-dock-field flex-grow-1">
                  <label htmlFor="hero-guests">
                    <Users size={12} aria-hidden="true" /> Guests
                  </label>
                  <select id="hero-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn-espresso py-3 px-3 text-nowrap">
                  Check <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
