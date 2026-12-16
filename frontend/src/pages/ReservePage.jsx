import React, { useEffect, useState } from "react";
import { ROOMS, SERVICE_CATALOG, fetchRooms, fetchServices } from "../services/hotelService";
import { useRouter } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import BookingForm from "../components/BookingForm";

export default function ReservePage() {
  const { searchParams, routeState } = useRouter();
  const [rooms, setRooms] = useState(ROOMS);
  const [services, setServices] = useState(SERVICE_CATALOG);

  useEffect(() => {
    let active = true;
    Promise.all([fetchRooms(ROOMS), fetchServices(SERVICE_CATALOG)]).then(([liveRooms, liveServices]) => {
      if (!active) return;
      setRooms(liveRooms);
      setServices(liveServices);
    });
    return () => {
      active = false;
    };
  }, []);

  const suiteFromQuery = searchParams.get("suite");
  const checkInFromQuery = searchParams.get("checkIn");
  const checkOutFromQuery = searchParams.get("checkOut");
  const guestsFromQuery = searchParams.get("guests");

  const prefillData = {
    ...(routeState || {}),
    room_type: routeState?.room_type || suiteFromQuery || undefined,
    check_in: routeState?.check_in || checkInFromQuery || undefined,
    check_out: routeState?.check_out || checkOutFromQuery || undefined,
    guests: routeState?.guests || guestsFromQuery || undefined,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Reservations"
        title="Direct Stay Booking &"
        highlight="Owner WhatsApp."
        subtitle="Calculate your stay folio, generate a printable voucher, and send full booking details to the owner."
      />

      <section className="section-pad bg-linen">
        <div className="container">
          <BookingForm rooms={rooms} services={services} prefillData={prefillData} hideTitle />
        </div>
      </section>
    </div>
  );
}
