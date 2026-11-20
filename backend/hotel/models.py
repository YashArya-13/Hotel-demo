from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class RoomType(models.Model):
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    price_per_night = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(0)]
    )
    max_guests = models.PositiveSmallIntegerField(
        default=2, validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    image_url = models.URLField(blank=True, max_length=500)
    amenities = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["price_per_night", "name"]

    def __str__(self):
        return self.name


class BookingRequest(models.Model):
    STATUS_CHOICES = [
        ("NEW", "New request"),
        ("CONTACTED", "Contacted"),
        ("CONFIRMED", "Confirmed"),
        ("CANCELLED", "Cancelled"),
    ]
    guest_name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    room_type = models.ForeignKey(
        RoomType, on_delete=models.PROTECT, related_name="booking_requests"
    )
    check_in = models.DateField()
    check_out = models.DateField()
    guests = models.PositiveSmallIntegerField(
        default=2, validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    message = models.TextField(max_length=1000, blank=True)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default="NEW")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.guest_name} - {self.check_in} to {self.check_out}"
