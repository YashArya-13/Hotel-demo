import React from "react";
import { ArrowRight, Compass, Home as HomeIcon, BedDouble, MapPin } from "lucide-react";
import { Link } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";

export default function NotFoundPage({ pathname = "" }) {
  return (
    <div className="bg-linen">
      <PageHeader
        eyebrow="404 · Not Found"
        title="Page Not"
        highlight="Found."
        subtitle="The page you requested could not be found on Mulberry Homestays."
      />

      <section className="section-pad pt-4">
        <div className="container">
          <div
            className="p-4 p-md-5 rounded border bg-paper text-center mx-auto"
            style={{ borderColor: "var(--line)", maxWidth: "680px" }}
          >
            <div className="x-small fw-bold text-uppercase tracking-wide text-accent mb-2">
              HTTP 404 · Missing Route
            </div>
            <h2 className="font-serif fs-2 text-ink mb-3">
              Let&apos;s Guide You Back to Our Homestay
            </h2>
            <p className="small text-secondary-stone mb-4">
              {pathname
                ? `We could not locate "${pathname}" on www.mulberrycorbetthomestay.com.`
                : "This URL may have moved or been typed incorrectly."}{" "}
              Explore our 10-room property in Bailpokhra, Ramnagar or jump directly to reservations.
            </p>

            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link to="/" className="btn-espresso">
                <HomeIcon size={14} /> Return Home
              </Link>
              <Link to="/suites" className="btn-stone-outline">
                <BedDouble size={14} /> Rooms &amp; Services
              </Link>
              <Link to="/attractions" className="btn-stone-outline">
                <MapPin size={14} /> Explore Nearby
              </Link>
              <Link to="/guide" className="btn-stone-outline">
                <Compass size={14} /> Travel Guide
              </Link>
              <Link to="/reserve" className="btn-stone-outline">
                Reserve Stay <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
