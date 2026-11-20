from django.urls import path
from .views import (
    RoomListView,
    BookingRequestCreateView,
    api_root,
    booking_voucher,
    concierge_chat,
)

urlpatterns = [
    path("", api_root, name="api-root"),
    path("rooms/", RoomListView.as_view(), name="room-list"),
    path("booking-requests/", BookingRequestCreateView.as_view(), name="booking-request-create"),
    path("booking-requests/<int:pk>/voucher/", booking_voucher, name="booking-voucher"),
    path("concierge-chat/", concierge_chat, name="concierge-chat"),
]
