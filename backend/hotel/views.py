import os
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.core.mail import send_mail
from django.conf import settings
from .models import RoomType, BookingRequest
from .serializers import RoomTypeSerializer, BookingRequestSerializer


@api_view(["GET"])
@permission_classes([AllowAny])
def api_root(request):
    return Response({
        "status": "ok",
        "service": "Mulberry Hotel API",
        "endpoints": {
            "rooms": request.build_absolute_uri("rooms/"),
            "booking_requests": request.build_absolute_uri("booking-requests/"),
            "concierge_chat": request.build_absolute_uri("concierge-chat/"),
        },
    })


class RoomListView(generics.ListAPIView):
    queryset = RoomType.objects.filter(is_active=True)
    serializer_class = RoomTypeSerializer
    permission_classes = [AllowAny]


class BookingRequestCreateView(generics.CreateAPIView):
    queryset = BookingRequest.objects.all()
    serializer_class = BookingRequestSerializer
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        booking = serializer.save()

        # Send confirmation email to guest
        try:
            subject = f"Mulberry Hotel · Reservation Enquiry #{booking.id} Confirmed"
            message = (
                f"Dear {booking.guest_name},\n\n"
                f"Thank you for choosing Mulberry Hotel & Private Reserve, Ramnagar, Uttarakhand.\n\n"
                f"Your reservation enquiry has been received with pleasure:\n"
                f"--------------------------------------------------\n"
                f"Confirmation Reference: #{booking.id}\n"
                f"Sanctuary Suite: {booking.room_type.name}\n"
                f"Check-In Date: {booking.check_in}\n"
                f"Check-Out Date: {booking.check_out}\n"
                f"Number of Guests: {booking.guests}\n"
                f"Nightly Folio: INR {booking.room_type.price_per_night}\n"
                f"--------------------------------------------------\n\n"
                f"Our VIP Concierge team is currently reviewing your dates and special requests.\n"
                f"For urgent assistance or to coordinate Jim Corbett Tiger Safari permits,\n"
                f"you may reach our 24/7 Concierge at +91 95488 14363 or via WhatsApp.\n\n"
                f"Warmest regards,\n"
                f"The Concierge & General Management\n"
                f"Mulberry Hotel & Private Reserve · Bailpokhra, Ramnagar, Uttarakhand"
            )
            from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "reservations@mulberryhotel.com")
            send_mail(
                subject,
                message,
                from_email,
                [booking.email],
                fail_silently=True,
            )

            # Send alert to hotel staff
            staff_email = getattr(settings, "HOTEL_STAFF_EMAIL", "concierge@mulberryhotel.com")
            staff_subject = f"⚡ NEW RESERVATION: #{booking.id} - {booking.guest_name} ({booking.room_type.name})"
            staff_message = (
                f"New reservation enquiry received on the portal:\n\n"
                f"ID: #{booking.id}\n"
                f"Guest: {booking.guest_name}\n"
                f"Phone: {booking.phone}\n"
                f"Email: {booking.email}\n"
                f"Room: {booking.room_type.name}\n"
                f"Dates: {booking.check_in} to {booking.check_out} ({booking.guests} guests)\n"
                f"Notes: {booking.message}\n"
            )
            send_mail(
                staff_subject,
                staff_message,
                from_email,
                [staff_email],
                fail_silently=True,
            )
        except Exception as e:
            # Email delivery should not block booking creation
            print(f"Notice: Email notification handled ({e})")


@api_view(["GET"])
@permission_classes([AllowAny])
def booking_voucher(request, pk):
    try:
        booking = BookingRequest.objects.get(pk=pk)
    except BookingRequest.DoesNotExist:
        return Response({"error": "Reservation not found."}, status=status.HTTP_404_NOT_FOUND)

    nights = max(1, (booking.check_out - booking.check_in).days)
    total_est = float(booking.room_type.price_per_night) * nights

    return Response({
        "booking_id": booking.id,
        "guest_name": booking.guest_name,
        "email": booking.email,
        "phone": booking.phone,
        "room_name": booking.room_type.name,
        "price_per_night": float(booking.room_type.price_per_night),
        "check_in": booking.check_in,
        "check_out": booking.check_out,
        "nights": nights,
        "guests": booking.guests,
        "estimated_total": total_est,
        "message": booking.message,
        "status": booking.status,
        "hotel": {
            "name": "Mulberry Hotel & Private Reserve",
            "address": "Bailpokhra, Ramnagar, Nainital District, Uttarakhand, 244715, India",
            "phone": "+91 95488 14363",
            "email": "concierge@mulberryhotel.com",
            "check_in_time": "14:00 (2:00 PM)",
            "check_out_time": "11:00 (11:00 AM)",
        },
        "qr_verification_code": f"MULBERRY-{booking.id}-{booking.guest_name[:3].upper()}-{booking.check_in}",
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def concierge_chat(request):
    """
    Intelligent Sanctuary Concierge Knowledge Engine
    Answers guest inquiries about safaris, dining, spa, airport routes, and check-in policies.
    """
    query = (request.data.get("message") or "").strip().lower()

    if not query:
        return Response({"reply": "Greetings from Mulberry Hotel & Reserve. How may our concierge team assist your stay today?"})

    # Knowledge Base Matches
    if any(k in query for k in ["safari", "tiger", "corbett", "permit", "dhikala", "bijrani", "jhirna"]):
        reply = (
            "Jim Corbett Tiger Safaris operate in morning (05:45 AM) and afternoon (02:30 PM) shifts. "
            "Our VIP Concierge assists in securing government permits and private open 4x4 vehicles with veteran naturalists "
            "for Dhikala, Bijrani, and Jhirna zones. We recommend requesting permits at least 15 to 30 days in advance."
        )
    elif any(k in query for k in ["reach", "location", "airport", "delhi", "pantnagar", "train", "drive", "distance", "map"]):
        reply = (
            "Mulberry Hotel is nestled in Bailpokhra, Ramnagar, Uttarakhand (15 mins from Ramnagar railway station). "
            "From New Delhi, it is a picturesque 5-hour drive via NH9 (245 km). "
            "The nearest airport is Pantnagar (78 km · ~1.5 hrs), followed by Dehradun (190 km). "
            "Private chauffeur and helipad transfers can be coordinated through our concierge."
        )
    elif any(k in query for k in ["food", "dining", "restaurant", "dinner", "breakfast", "menu", "chef", "bar", "kumaon"]):
        reply = (
            "We offer 3 signature dining experiences: The Kumaon Terrace (starlit fine dining featuring organic Himalayan produce), "
            "The Orchard Bar & Lounge (single malts and mountain botanicals), and private in-villa candlelight barbecues. "
            "Complimentary breakfast is served from 7:30 AM to 10:30 AM."
        )
    elif any(k in query for k in ["spa", "ayurveda", "massage", "wellness", "pool", "soma"]):
        reply = (
            "Soma Wellness & Ayurveda Spa offers authentic Abhyanga rituals, Himalayan cedar hot stone therapy, and Shirodhara. "
            "Our 35-meter heated emerald infinity pool overlooks the sal forest canopy and is open from 6:30 AM to 9:30 PM."
        )
    elif any(k in query for k in ["check-in", "check in", "checkout", "check out", "timing", "hours"]):
        reply = (
            "Check-in begins at 2:00 PM and check-out is at 11:00 AM. "
            "Early check-in and extended late check-out are accommodated based on availability, "
            "and our Arrival Forest Lounge is at your disposal at all times."
        )
    elif any(k in query for k in ["price", "cost", "tariff", "rate", "book", "reserve"]):
        reply = (
            "Our suite tariffs range from ₹2,800/night for the Classic Comfort Room to ₹8,500/night for the 2-Bedroom Family Villa. "
            "You can choose to 'Pay at Hotel' or submit an instant reservation enquiry with zero upfront payment required."
        )
    elif any(k in query for k in ["pet", "dog", "animal"]):
        reply = (
            "To safeguard the serene forest ecosystem and local wildlife, pets are permitted exclusively in select private ground-floor villas by prior arrangement."
        )
    else:
        reply = (
            "Thank you for contacting Mulberry Hotel Concierge. We are delighted to assist with suite bookings, Corbett tiger safaris, "
            "private candlelight dinners, and airport chauffeurs. You can also connect directly with our front desk at +91 95488 14363 or on WhatsApp."
        )

    return Response({
        "status": "ok",
        "reply": reply,
        "hotel_contact": "+91 95488 14363",
        "whatsapp_link": f"https://wa.me/{getattr(settings, 'HOTEL_WHATSAPP', '919548814363')}?text=Hello%20Mulberry%20Hotel",
    })
