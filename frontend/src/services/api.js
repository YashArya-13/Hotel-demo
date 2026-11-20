const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export const FALLBACK_ROOMS = [
  {
    id: 1,
    name: "Deluxe Garden Room",
    description: "Spacious and peaceful room overlooking lush garden landscapes, featuring a private balcony and handcrafted wooden furnishings.",
    price_per_night: 3500.00,
    max_guests: 2,
    image_url: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1000&auto=format&fit=crop&q=80",
    amenities: ["King Bed", "Garden View", "Air Conditioning", "Free High-Speed Wi-Fi", "Balcony", "Tea/Coffee Maker"],
    category: "Garden View",
    size: "520 sq. ft.",
  },
  {
    id: 2,
    name: "Executive Forest View Suite",
    description: "An expansive suite offering panoramic views of the Ramnagar forest canopy, separate living area, and premium bath amenities.",
    price_per_night: 5500.00,
    max_guests: 3,
    image_url: "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1000&auto=format&fit=crop&q=80",
    amenities: ["King Bed + Daybed", "Forest View", "Living Area", "Mini Bar", "Complimentary Breakfast", "Smart TV"],
    category: "Forest Suite",
    size: "820 sq. ft.",
  },
  {
    id: 3,
    name: "Mulberry Family Villa",
    description: "Two-bedroom retreat ideal for families and small groups, featuring an outdoor patio, bonfire access, and home-style comforts.",
    price_per_night: 8500.00,
    max_guests: 5,
    image_url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1000&auto=format&fit=crop&q=80",
    amenities: ["2 Bedrooms", "Private Patio", "Bonfire Access", "Dining Area", "2 En-suite Bathrooms", "Room Service"],
    category: "Private Villa",
    size: "1,450 sq. ft.",
  },
  {
    id: 4,
    name: "Classic Comfort Room",
    description: "Cozy and tranquil sanctuary designed for solo travelers or couples seeking a quiet base after exploring Ramnagar.",
    price_per_night: 2800.00,
    max_guests: 2,
    image_url: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000&auto=format&fit=crop&q=80",
    amenities: ["Queen Bed", "En-suite Shower", "Work Desk", "Complimentary Water", "Daily Housekeeping"],
    category: "Classic Room",
    size: "410 sq. ft.",
  },
];

export async function getRooms() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const response = await fetch(`${API_URL}/rooms/`, { signal: controller.signal });
    clearTimeout(timer);
    if (!response.ok) throw new Error("Unable to fetch rooms from server.");
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      return data;
    }
    return FALLBACK_ROOMS;
  } catch (err) {
    console.warn("Using curated fallback room data:", err.message);
    return FALLBACK_ROOMS;
  }
}

export async function createBooking(payload) {
  const response = await fetch(`${API_URL}/booking-requests/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Invalid response received from the reservation server.");
  }
  if (!response.ok) {
    const firstError = Object.values(data).flat()[0];
    throw new Error(firstError || "Unable to submit your VIP reservation enquiry.");
  }
  return data;
}

export async function askConcierge(message) {
  try {
    const response = await fetch(`${API_URL}/concierge-chat/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    if (!response.ok) throw new Error("Concierge offline");
    return await response.json();
  } catch (e) {
    return {
      reply: "Greetings from Mulberry Hotel & Reserve. Our 24/7 VIP Concierge desk is at your service. For immediate personal coordination, please call +91 95488 14363 or message us on WhatsApp.",
    };
  }
}

export async function getBookingVoucher(id) {
  try {
    const response = await fetch(`${API_URL}/booking-requests/${id}/voucher/`);
    if (!response.ok) throw new Error("Voucher not found");
    return await response.json();
  } catch (e) {
    return null;
  }
}
