from datetime import date, timedelta
from django.test import TestCase
from rest_framework.test import APIClient
from .models import RoomType, BookingRequest


class BookingRequestAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.room = RoomType.objects.create(
            name="Deluxe Room",
            price_per_night=3500,
            max_guests=2,
            is_active=True,
        )

    def test_booking_request_is_created(self):
        response = self.client.post(
            "/api/booking-requests/",
            {
                "guest_name": "Test Guest",
                "email": "guest@example.com",
                "phone": "9876543210",
                "room_type": self.room.id,
                "check_in": (date.today() + timedelta(days=2)).isoformat(),
                "check_out": (date.today() + timedelta(days=3)).isoformat(),
                "guests": 2,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(BookingRequest.objects.count(), 1)
        self.assertEqual(response.data["room_type_name"], "Deluxe Room")

    def test_room_list_api(self):
        response = self.client.get("/api/rooms/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["name"], "Deluxe Room")

    def test_booking_past_date_fails(self):
        response = self.client.post(
            "/api/booking-requests/",
            {
                "guest_name": "Test Guest",
                "email": "guest@example.com",
                "phone": "9876543210",
                "room_type": self.room.id,
                "check_in": (date.today() - timedelta(days=1)).isoformat(),
                "check_out": (date.today() + timedelta(days=1)).isoformat(),
                "guests": 2,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("check_in", response.data)

    def test_booking_checkout_before_checkin_fails(self):
        response = self.client.post(
            "/api/booking-requests/",
            {
                "guest_name": "Test Guest",
                "email": "guest@example.com",
                "phone": "9876543210",
                "room_type": self.room.id,
                "check_in": (date.today() + timedelta(days=5)).isoformat(),
                "check_out": (date.today() + timedelta(days=4)).isoformat(),
                "guests": 2,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("check_out", response.data)

    def test_booking_voucher_endpoint(self):
        booking = BookingRequest.objects.create(
            guest_name="Lady Eleanor",
            email="eleanor@luxury.com",
            phone="9876543210",
            room_type=self.room,
            check_in=date.today() + timedelta(days=2),
            check_out=date.today() + timedelta(days=5),
            guests=2,
        )
        response = self.client.get(f"/api/booking-requests/{booking.id}/voucher/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["guest_name"], "Lady Eleanor")
        self.assertEqual(response.data["nights"], 3)
        self.assertIn("qr_verification_code", response.data)

    def test_concierge_chat_endpoint(self):
        response = self.client.post(
            "/api/concierge-chat/",
            {"message": "What time is the Corbett tiger safari?"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Dhikala", response.data["reply"])
