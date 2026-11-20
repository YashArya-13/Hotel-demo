from django.core.management.base import BaseCommand
from hotel.models import RoomType

SAMPLE_ROOMS = [
    {
        "name": "Deluxe Garden Room",
        "description": "Spacious and peaceful room overlooking lush garden landscapes, featuring a private balcony and handcrafted wooden furnishings.",
        "price_per_night": 3500.00,
        "max_guests": 2,
        "image_url": "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1000&auto=format&fit=crop&q=80",
        "amenities": ["King Bed", "Garden View", "Air Conditioning", "Free High-Speed Wi-Fi", "Balcony", "Tea/Coffee Maker"],
        "is_active": True,
    },
    {
        "name": "Executive Forest View Suite",
        "description": "An expansive suite offering panoramic views of the Ramnagar forest canopy, separate living area, and premium bath amenities.",
        "price_per_night": 5500.00,
        "max_guests": 3,
        "image_url": "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1000&auto=format&fit=crop&q=80",
        "amenities": ["King Bed + Daybed", "Forest View", "Living Area", "Mini Bar", "Complimentary Breakfast", "Smart TV"],
        "is_active": True,
    },
    {
        "name": "Mulberry Family Villa",
        "description": "Two-bedroom retreat ideal for families and small groups, featuring an outdoor patio, bonfire access, and home-style comforts.",
        "price_per_night": 8500.00,
        "max_guests": 5,
        "image_url": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1000&auto=format&fit=crop&q=80",
        "amenities": ["2 Bedrooms", "Private Patio", "Bonfire Access", "Dining Area", "2 En-suite Bathrooms", "Room Service"],
        "is_active": True,
    },
    {
        "name": "Classic Comfort Room",
        "description": "Cozy and tranquil sanctuary designed for solo travelers or couples seeking a quiet base after exploring Ramnagar.",
        "price_per_night": 2800.00,
        "max_guests": 2,
        "image_url": "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000&auto=format&fit=crop&q=80",
        "amenities": ["Queen Bed", "En-suite Shower", "Work Desk", "Complimentary Water", "Daily Housekeeping"],
        "is_active": True,
    },
]


class Command(BaseCommand):
    help = "Seed initial room types for Mulberry Hotel"

    def handle(self, *args, **options):
        created_count = 0
        updated_count = 0

        for data in SAMPLE_ROOMS:
            room, created = RoomType.objects.update_or_create(
                name=data["name"],
                defaults=data,
            )
            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully seeded rooms! Created: {created_count}, Updated: {updated_count}"
            )
        )

