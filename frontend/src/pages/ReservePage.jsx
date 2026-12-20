import React from "react";
import { useRouter } from "../context/RouterContext";
import QuickEnquiryForm from "../components/QuickEnquiryForm";

export default function ReservePage() {
  const { searchParams, routeState } = useRouter();

  const checkInFromQuery = searchParams.get("checkIn");
  const checkOutFromQuery = searchParams.get("checkOut");

  const prefillData = {
    check_in: routeState?.check_in || checkInFromQuery || undefined,
    check_out: routeState?.check_out || checkOutFromQuery || undefined,
  };

  return (
    <section
      className="bg-linen d-flex align-items-center"
      style={{ paddingTop: "108px", paddingBottom: "48px", minHeight: "calc(100vh - 120px)" }}
    >
      <div className="container">
        <div className="mx-auto text-center mb-4" style={{ maxWidth: "540px" }}>
          <h1 className="editorial-heading mb-2">Plan Your Stay</h1>
          <p className="small text-secondary-stone mb-0">
            Send a quick enquiry and our team will contact you.
          </p>
        </div>

        <QuickEnquiryForm prefillData={prefillData} />
      </div>
    </section>
  );
}
