import React from "react";
import { Link } from "../context/RouterContext";

export default function PageHeader({ eyebrow, title, highlight, subtitle }) {
  return (
    <section className="subpage-hero">
      <div className="container">
        <div className="d-flex flex-wrap align-items-center gap-2 x-small text-muted-stone mb-3">
          <Link to="/" className="text-muted-stone">
            Home
          </Link>
          <span>/</span>
          <span className="text-ink fw-medium">{eyebrow}</span>
        </div>

        <div className="row align-items-end">
          <div className="col-lg-8">
            <h1 className="editorial-heading">
              {title} {highlight && <em>{highlight}</em>}
            </h1>
          </div>
          {subtitle && (
            <div className="col-lg-4 mt-3 mt-lg-0 text-lg-end">
              <p className="small text-secondary-stone mb-0">{subtitle}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
