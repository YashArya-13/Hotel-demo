import React from "react";
import { ROOMS } from "../services/hotelService";
import { useRouter } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import BookingForm from "../components/BookingForm";

export default function ReservePage() {
  const { searchParams, routeState } = useRouter();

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
          <BookingForm rooms={ROOMS} prefillData={prefillData} hideTitle />
        </div>
      </section>
    </div>
  );
}
