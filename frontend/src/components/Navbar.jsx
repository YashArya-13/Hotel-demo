import React, { useState, useEffect } from "react";
import { Menu, X, Globe, Sparkles } from "lucide-react";
import { useCurrency } from "../context/CurrencyContext";
import { Link, useRouter } from "../context/RouterContext";

export default function Navbar({ onOpenAiChat }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currency, changeCurrency, currencies } = useCurrency();
  const { pathname } = useRouter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isLightHeader = scrolled || pathname !== "/";

  const navItems = [
    { label: "Home", to: "/" },
    { label: "Rooms & Services", to: "/suites" },
    { label: "Experiences", to: "/experiences" },
    { label: "Explore Nearby", to: "/attractions" },
    { label: "Dining & Kitchen", to: "/dining" },
    { label: "Gallery", to: "/gallery" },
    { label: "Concierge", to: "/concierge" },
  ];

  return (
    <header className={`site-header ${isLightHeader ? "scrolled" : ""}`}>
      <nav className="navbar navbar-expand-lg py-0" aria-label="Primary Navigation">
        <div className="container">
          <Link className="d-inline-block flex-shrink-0" to="/" onClick={() => setMobileOpen(false)}>
            <span className="brand-wordmark">MULBERRY</span>
            <span className="brand-tagline">Homestays · Bailpokhra · Ramnagar</span>
          </Link>

          <button
            className="border-0 bg-transparent text-reset d-lg-none p-2"
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="main-nav-drawer"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div
            id="main-nav-drawer"
            className={`collapse navbar-collapse ${mobileOpen ? "show mobile-drawer" : ""}`}
          >
            <ul className="navbar-nav mx-auto mb-3 mb-lg-0">
              {navItems.map((item) => (
                <li className="nav-item" key={item.to}>
                  <Link
                    className={`nav-link nav-item-link ${pathname === item.to ? "active" : ""}`}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="d-flex flex-wrap flex-lg-nowrap align-items-center gap-2 flex-shrink-0">
              <div className="header-pill-ctrl text-nowrap">
                <Globe size={13} />
                <select
                  className="header-currency"
                  value={currency.code}
                  onChange={(e) => changeCurrency(e.target.value)}
                  aria-label="Select Currency"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="header-pill-ctrl text-nowrap"
                onClick={() => {
                  setMobileOpen(false);
                  if (onOpenAiChat) onOpenAiChat();
                }}
              >
                <Sparkles size={13} />
                <span>AI Chat</span>
              </button>

              <Link
                to="/reserve"
                className={`${isLightHeader || mobileOpen ? "btn-espresso" : "btn-hero-light"} py-2 px-3 text-nowrap`}
                onClick={() => setMobileOpen(false)}
              >
                Reserve
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
