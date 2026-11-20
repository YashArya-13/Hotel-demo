from django.contrib import admin
from .models import RoomType, BookingRequest

@admin.register(RoomType)
class RoomTypeAdmin(admin.ModelAdmin):
    list_display = ("name", "price_per_night", "max_guests", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name",)


@admin.register(BookingRequest)
class BookingRequestAdmin(admin.ModelAdmin):
    list_display = ("guest_name", "room_type", "check_in", "check_out", "guests", "status", "created_at")
    list_filter = ("status", "check_in", "room_type")
    search_fields = ("guest_name", "email", "phone")
    list_editable = ("status",)
    readonly_fields = ("created_at",)
