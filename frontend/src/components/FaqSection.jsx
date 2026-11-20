import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqs = [
    {
      q: "Where is Mulberry Hotel located and how do we reach it?",
      a: "Mulberry Hotel is situated in Bailpokhra, Ramnagar, Nainital District, Uttarakhand — approximately 15 minutes from the Ramnagar railway station and the primary Corbett National Park safari gates. By air, guests can fly into Pantnagar Airport (80 km, private chauffeur available upon request) or Indira Gandhi International Airport, New Delhi (approx. 5 hours by expressway).",
    },
    {
      q: "Can the hotel assist with Jim Corbett Tiger Safari permits?",
      a: "Yes. Jim Corbett National Park safari permits are regulated by government forest departments and require advance booking with government photo IDs. Our dedicated VIP concierge desk assists guests in securing jeep safari permits, private naturalists, and exclusive gate pickups.",
    },
    {
      q: "What are the standard check-in and check-out timings?",
      a: "Check-in begins at 2:00 PM and check-out is at 11:00 AM. Early check-in and extended late check-out can be requested subject to availability, and our Arrival & Departure Forest Lounge is at your disposal at all times.",
    },
    {
      q: "What bespoke dining experiences are offered for private celebrations?",
      a: "We curate romantic candlelit poolside dinners, starlit garden barbecues with a private master chef, and sunset champagne picnics on the banks of the Kosi River. Customized degustation menus and floral decorations are coordinated seamlessly by your personal concierge.",
    },
    {
      q: "What is your reservation and cancellation policy?",
      a: "All online enquiries placed through this website are reviewed directly by our concierge management. Once room availability and rates are verified, our team confirms your reservation. Flexible cancellation and date amendments are offered up to 7 days prior to check-in.",
    },
  ];

  return (
    <section className="faq-section section-padding bg-noir" id="faq">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <div className="section-label-luxury justify-content-center">
            <span className="label-line"></span>
            CONCIERGE DESK
            <span className="label-line"></span>
          </div>
          <h2 className="section-headline-serif text-white">
            Frequently Inquired<br />
            <em>Guest Privileges & Details</em>
          </h2>
          <p className="text-muted-luxury mt-3">
            Find answers to common guest questions about arrival, wildlife safari coordination, and bespoke resort amenities.
          </p>
        </div>

        <div className="max-w-850 mx-auto">
          <div className="luxury-accordion">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div className="accordion-item" key={index}>
                  <button
                    className={`accordion-button d-flex justify-content-between align-items-center w-100 ${isOpen ? "" : "collapsed"}`}
                    type="button"
                    onClick={() => toggle(index)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      className="ms-3 transition-transform"
                      style={{
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.3s ease",
                        color: isOpen ? "#dfba73" : "#a6b2a4",
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div className="accordion-body">
                      <p className="mb-0">{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
