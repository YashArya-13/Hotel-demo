from datetime import date
from rest_framework import serializers
from .models import RoomType, BookingRequest


class RoomTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomType
        fields = [
            "id",
            "name",
            "description",
            "price_per_night",
            "max_guests",
            "image_url",
            "amenities",
            "is_active",
        ]


class BookingRequestSerializer(serializers.ModelSerializer):
    room_type_name = serializers.CharField(source="room_type.name", read_only=True)

    class Meta:
        model = BookingRequest
        fields = [
            "id",
            "guest_name",
            "email",
            "phone",
            "room_type",
            "room_type_name",
            "check_in",
            "check_out",
            "guests",
            "message",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]

    def validate(self, attrs):
        check_in = attrs.get("check_in")
        check_out = attrs.get("check_out")

        if check_in and check_in < date.today():
            raise serializers.ValidationError({"check_in": "Check-in cannot be in the past."})

        if check_in and check_out and check_out <= check_in:
            raise serializers.ValidationError({"check_out": "Check-out must be after check-in."})

        room = attrs.get("room_type")
        guests = attrs.get("guests", 2)

        if room:
            if not room.is_active:
                raise serializers.ValidationError({"room_type": "This room type is currently unavailable."})
            if guests and guests > room.max_guests:
                raise serializers.ValidationError(
                    {"guests": f"This room accommodates up to {room.max_guests} guests."}
                )

        return attrs
