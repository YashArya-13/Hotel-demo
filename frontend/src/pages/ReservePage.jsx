import React, { useEffect, useState } from "react";
import { ROOMS, fetchRooms } from "../services/hotelService";
import { useRouter } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import QuickEnquiryForm from "../components/QuickEnquiryForm";

export default function ReservePage() {
  const { searchParams, routeState } = useRouter();
  const [rooms, setRooms] = useState(ROOMS);

  useEffect(() => {
    let active = true;
    fetchRooms(ROOMS).then((liveRooms) => {
      if (!active) return;
      setRooms(liveRooms);
    });
    return () => {
      active = false;
    };
  }, []);

  const suiteFromQuery = searchParams.get("suite");
  const serviceFromQuery = searchParams.get("service");
  const typeFromQuery = searchParams.get("type");
  const checkInFromQuery = searchParams.get("checkIn");
  const checkOutFromQuery = searchParams.get("checkOut");
  const guestsFromQuery = searchParams.get("guests");

  const prefillData = {
    ...(routeState || {}),
    enquiry_type: routeState?.enquiry_type || typeFromQuery || undefined,
    serviceQuery: serviceFromQuery || undefined,
    room_type: routeState?.room_type || suiteFromQuery || undefined,
    check_in: routeState?.check_in || checkInFromQuery || undefined,
    check_out: routeState?.check_out || checkOutFromQuery || undefined,
    guests: routeState?.guests || guestsFromQuery || undefined,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Quick Booking Enquiry"
        title="Send a Quick"
        highlight="Enquiry."
        subtitle="Share your stay or celebration dates in 30 seconds — our Mulberry Homestays desk will confirm availability right away."
      />

      <section className="section-pad bg-linen">
        <div className="container">
          <QuickEnquiryForm rooms={rooms} prefillData={prefillData} />
        </div>
      </section>
    </div>
  );
}
