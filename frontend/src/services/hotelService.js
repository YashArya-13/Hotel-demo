import emailjs from "@emailjs/browser";
import { supabase, isSupabaseConfigured } from "./supabase";
import { CONTACT_INFO, getOfficialWhatsappDigits } from "../config/contactConfig";

const STORAGE_KEY = "mulberry_reservations_v1";

export function getIndiaTodayStr() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export const HOTEL_INFO = {
  name: CONTACT_INFO.businessName,
  address: CONTACT_INFO.location,
  fullAddress: CONTACT_INFO.fullAddress,
  googleMapsUrl: CONTACT_INFO.googleMapsUrl,
  phone: CONTACT_INFO.phoneDisplay,
  email: CONTACT_INFO.email,
  checkIn: CONTACT_INFO.checkInTime,
  checkOut: CONTACT_INFO.checkOutTime,
  taxNotice: CONTACT_INFO.taxNotice,
};

export function getOwnerWhatsappNumber() {
  return getOfficialWhatsappDigits();
}

export function getEmailJsConfig() {
  return {
    serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID?.trim() || "",
    templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID?.trim() || "",
    publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY?.trim() || "",
    attachmentSupported:
      String(import.meta.env.VITE_EMAILJS_ATTACHMENT_SUPPORTED || "false").toLowerCase() === "true",
    attachmentVar: import.meta.env.VITE_EMAILJS_ATTACHMENT_VAR?.trim() || "my_pdf",
  };
}

export const ROOMS = [
  {
    id: 1,
    name: "Family Room (1 BHK)",
    description:
      "1 Bedroom + Hall + private Guests Self Kitchen. Ideal for families and small groups seeking a comfortable homestyle stay.",
    price_per_night: 4500.0,
    max_guests: 4,
    image_url: "/images/suite-deluxe.webp",
    amenities: [
      "1 Bedroom + Hall",
      "Guests Self Kitchen",
      "Wi-Fi Available",
      "Parking Facility",
      "Home-Style Meals Option",
      "Pool Access (On Demand)",
    ],
    category: "Family BHK",
    size: "1 BHK Suite",
  },
  {
    id: 2,
    name: "Family Room (2 BHK)",
    description:
      "2 Bedrooms + expansive family hall + Guests Self Kitchen. Designed spaciously for larger families and group retreats.",
    price_per_night: 7000.0,
    max_guests: 6,
    image_url: "/images/homestay-exterior.webp",
    amenities: [
      "2 Bedrooms + Large Hall",
      "Guests Self Kitchen",
      "Garden & Veranda Access",
      "Wi-Fi Available",
      "Parking Facility",
      "Pool Access (On Demand)",
    ],
    category: "Family BHK",
    size: "2 BHK Wing",
  },
  {
    id: 3,
    name: "Single Room (with A.C.)",
    description:
      "Deluxe Room – A.C. featuring climate-controlled comfort, plush double bedding, sitting chairs, and scenic foothill light.",
    price_per_night: 4000.0,
    max_guests: 2,
    image_url: "/images/room-ac-deluxe.webp",
    amenities: [
      "Split A.C.",
      "Deluxe Double Bed",
      "Sitting Lounge",
      "Wi-Fi Available",
      "Parking Facility",
      "Pool Access (On Demand)",
    ],
    category: "Private Rooms",
    size: "Deluxe A.C.",
  },
  {
    id: 4,
    name: "Single Room (without A.C.)",
    description:
      "Classic Room – Non A.C. offering comfortable, budget-friendly double bedding and calm natural ventilation.",
    price_per_night: 3000.0,
    max_guests: 2,
    image_url: "/images/suite-classic.webp",
    amenities: [
      "Classic Non-A.C.",
      "Wooden Double Bed",
      "Natural Ventilation",
      "Wi-Fi Available",
      "Parking Facility",
    ],
    category: "Private Rooms",
    size: "Classic Non-A.C.",
  },
  {
    id: 5,
    name: "Single Room (Basic)",
    description:
      "Basic Room – Non A.C. tailored for simple, clean, and economical private stays close to Ramnagar & Jim Corbett.",
    price_per_night: 2000.0,
    max_guests: 2,
    image_url: "/images/suite-serene.webp",
    amenities: [
      "Basic Non-A.C.",
      "Double Bed",
      "Crisp Linens",
      "Wi-Fi Available",
      "Parking Facility",
    ],
    category: "Budget & Sharing",
    size: "Basic Non-A.C.",
  },
  {
    id: 6,
    name: "Single Bed in Room",
    description:
      "Individual single bed on sharing basis — ideal for solo travellers or guests who only want a clean single bed to sleep.",
    price_per_night: 800.0,
    max_guests: 1,
    image_url: "/images/room-twin-sharing.webp",
    amenities: [
      "Single Bed Only (Per Bed)",
      "Fresh Linens & Pillow",
      "Shared Room & Desk",
      "Wi-Fi Available",
      "Home-Style Meals Option",
    ],
    category: "Budget & Sharing",
    size: "Single Bed Only",
  },
];

export const SERVICE_CATALOG = [
  {
    id: "swimming_pool",
    name: "Swimming Pool Access",
    detail: "Indoor pool access (On Demand)",
    price: 150,
    unit: "per person",
    perPerson: true,
    image: "/images/swimming-pool.webp",
  },
  {
    id: "party_room",
    name: "Party Room",
    detail: "Family & group gatherings (Up to 10 Families)",
    price: 3000,
    unit: "flat",
    perPerson: false,
    image: "/images/event-party-hall.webp",
  },
  {
    id: "kitty_party",
    name: "Kitty Party",
    detail: "Small group celebrations (Up to 10 Families)",
    price: 3000,
    unit: "flat",
    perPerson: false,
    image: "/images/dining-terrace.webp",
  },
  {
    id: "birthday",
    name: "Birthday Celebration",
    detail: "Room setup for birthday (Up to 15 Persons)",
    price: 2500,
    unit: "flat",
    perPerson: false,
    image: "/images/event-party-hall.webp",
  },
  {
    id: "conference",
    name: "Conference Room",
    detail: "Meetings, workshops & group discussions (Up to 10 Persons)",
    price: 5000,
    unit: "flat",
    perPerson: false,
    image: "/images/conference-room.webp",
  },
];

export const WEEKLY_MENU = [
  {
    day: "Monday (सोमवार)",
    breakfast: "Tea, Bread, Biscuit, Aloo Pyaaz Paratha, Poha",
    lunch: "Arhar Dal, Steamed Rice",
    dinner: "Aloo Gobhi Sabzi, Roti",
  },
  {
    day: "Tuesday (मंगलवार)",
    breakfast: "Chole Puri",
    lunch: "Peeli Moong Dal, Rice",
    dinner: "Aloo Matar Sabzi, Roti",
  },
  {
    day: "Wednesday (बुधवार)",
    breakfast: "Paneer Paratha",
    lunch: "Kumaoni Bhatt Dal, Rice",
    dinner: "Mixed Veg, Aloo, Roti",
  },
  {
    day: "Thursday (गुरुवार)",
    breakfast: "Aloo Tamatar Sabzi, Curd",
    lunch: "Rajma, Rice",
    dinner: "Aloo Ke Gutke, Roti",
  },
  {
    day: "Friday (शुक्रवार)",
    breakfast: "Aloo Pyaaz Paratha",
    lunch: "Kumaoni Gahat Dal, Rice",
    dinner: "Paneer Sabzi, Roti",
  },
  {
    day: "Saturday (शनिवार)",
    breakfast: "Paneer Paratha",
    lunch: "Kali Moong Dal, Rice",
    dinner: "Lauki Sabzi, Roti",
  },
  {
    day: "Sunday (रविवार)",
    breakfast: "Chole Puri",
    lunch: "Chana Dal, Rice",
    dinner: "Paneer Sabzi, Roti",
  },
];

export function normalizeLocalAssetUrl(url) {
  if (!url || typeof url !== "string") return "";
  return url.replace(/^(\/images\/[a-zA-Z0-9_-]+)\.jpg$/i, "$1.webp");
}

export function resolveRoomImage(room) {
  const url = normalizeLocalAssetUrl(room?.image_url);
  if (url && !url.includes("unsplash.com")) {
    return url;
  }
  const name = (room?.name || "").toLowerCase();
  if (name.includes("2 bhk")) return "/images/homestay-exterior.webp";
  if (name.includes("1 bhk") || name.includes("family")) return "/images/suite-deluxe.webp";
  if (name.includes("without a.c")) return "/images/suite-classic.webp";
  if (name.includes("a.c")) return "/images/room-ac-deluxe.webp";
  if (name.includes("bed") || name.includes("sharing")) return "/images/room-twin-sharing.webp";
  return "/images/suite-serene.webp";
}

export function getSavedBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function validateReservationInput(payload, rooms = ROOMS) {
  const errors = {};
  const todayStr = getIndiaTodayStr();
  const activeRooms = Array.isArray(rooms) && rooms.length ? rooms : ROOMS;
  const bookingMode =
    payload.booking_mode || (payload.room_type ? "both" : "services");
  const isServicesOnly = bookingMode === "services";

  const name = String(payload.guest_name || "").trim();
  if (name.length < 2 || name.length > 100) {
    errors.guest_name = "Please enter your full name (2–100 characters).";
  }

  const email = String(payload.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    errors.email = "Please enter a valid customer email address.";
  }

  const phoneDigits = String(payload.phone || "").replace(/\D/g, "");
  if (phoneDigits.length < 8 || phoneDigits.length > 15) {
    errors.phone = "Please enter a valid contact number (8–15 digits).";
  }

  let room = null;
  if (!isServicesOnly) {
    room = activeRooms.find((r) => Number(r.id) === Number(payload.room_type));
    if (!room) {
      errors.room_type = "Please select an available room or family BHK.";
    }
  } else {
    const selectedIds = Array.isArray(payload.service_ids) ? payload.service_ids : [];
    if (selectedIds.length === 0) {
      errors.services = "Please select at least one homestay service (Pool, Party, Kitty Party, Birthday, or Conference).";
    }
  }

  if (!payload.check_in || payload.check_in < todayStr) {
    errors.check_in = isServicesOnly
      ? "Visit / event date cannot be in the past."
      : "Check-in date cannot be in the past.";
  }

  if (!isServicesOnly) {
    if (!payload.check_out || (payload.check_in && payload.check_out <= payload.check_in)) {
      errors.check_out = "Check-out date must be after check-in date.";
    } else if (payload.check_in) {
      const nights = Math.round(
        (new Date(payload.check_out).getTime() - new Date(payload.check_in).getTime()) / 86400000
      );
      if (nights > 90) {
        errors.check_out = "Maximum single online reservation is 90 nights.";
      }
    }
  }

  const guests = Number(payload.guests) || 0;
  if (guests < 1) {
    errors.guests = "At least 1 guest is required.";
  } else if (!isServicesOnly && room && guests > room.max_guests) {
    errors.guests = `${room.name} accommodates up to ${room.max_guests} guests.`;
  } else if (isServicesOnly && guests > 100) {
    errors.guests = "For groups above 100 guests, please contact the owner desk directly.";
  }

  if (String(payload.notes || "").length > 1000) {
    errors.notes = "Special requests must be under 1,000 characters.";
  }

  return errors;
}

export function calculateServicesCost(serviceIds = [], guests = 1, catalog = SERVICE_CATALOG) {
  const activeCatalog = Array.isArray(catalog) && catalog.length ? catalog : SERVICE_CATALOG;
  let total = 0;
  const labels = [];
  for (const sid of serviceIds) {
    const svc = activeCatalog.find((s) => s.id === sid);
    if (!svc) continue;
    const isPerPerson = Boolean(svc.perPerson ?? svc.per_person);
    if (isPerPerson) {
      const amount = Number(svc.price) * Math.max(1, Number(guests) || 1);
      total += amount;
      labels.push(`${svc.name} (₹${Number(svc.price).toLocaleString("en-IN")} × ${guests} = ₹${amount.toLocaleString("en-IN")})`);
    } else {
      const amount = Number(svc.price);
      total += amount;
      labels.push(`${svc.name} (₹${amount.toLocaleString("en-IN")})`);
    }
  }
  return { total, labels };
}

export async function fetchRooms(fallback = ROOMS) {
  if (!isSupabaseConfigured || !supabase) return fallback;
  try {
    const { data, error } = await supabase
      .from("room_types")
      .select("id, name, description, price_per_night, max_guests, image_url, amenities, category, size, is_active")
      .eq("is_active", true)
      .order("id", { ascending: true });
    if (error || !Array.isArray(data) || data.length === 0) return fallback;
    return data.map((r) => ({
      ...r,
      image_url: normalizeLocalAssetUrl(r.image_url),
      price_per_night: Number(r.price_per_night),
      max_guests: Number(r.max_guests),
      amenities: Array.isArray(r.amenities) ? r.amenities : [],
    }));
  } catch {
    return fallback;
  }
}

export async function fetchServices(fallback = SERVICE_CATALOG) {
  if (!isSupabaseConfigured || !supabase) return fallback;
  try {
    const { data, error } = await supabase
      .from("services")
      .select("id, name, detail, price, unit, per_person, image, is_active")
      .eq("is_active", true)
      .order("id", { ascending: true });
    if (error || !Array.isArray(data) || data.length === 0) return fallback;
    return data.map((s) => ({
      ...s,
      image: normalizeLocalAssetUrl(s.image),
      price: Number(s.price),
      perPerson: Boolean(s.per_person),
    }));
  } catch {
    return fallback;
  }
}

export async function fetchWeeklyMenu(fallback = WEEKLY_MENU) {
  if (!isSupabaseConfigured || !supabase) return fallback;
  try {
    const { data, error } = await supabase
      .from("weekly_menu")
      .select("id, day, breakfast, lunch, dinner")
      .order("id", { ascending: true });
    if (error || !Array.isArray(data) || data.length === 0) return fallback;
    return data;
  } catch {
    return fallback;
  }
}

export async function fetchApprovedReviews(fallback = []) {
  if (!isSupabaseConfigured || !supabase) return fallback;
  try {
    // Column-level GRANT on public.reviews allows anon to select only these 5 columns
    const { data, error } = await supabase
      .from("reviews")
      .select("id, guest_name, rating, comment, created_at")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(9);
    if (error || !Array.isArray(data)) return fallback;
    return data;
  } catch {
    return fallback;
  }
}

export async function fetchPublishedGuestReviews() {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase.rpc("get_published_guest_reviews");
    if (!error && Array.isArray(data)) {
      return data;
    }
    return [];
  } catch {
    return [];
  }
}

export async function validateFeedbackInvitationToken(token) {
  if (!token) return { valid: false };
  try {
    const res = await fetch(`/api/guest-reviews?token=${encodeURIComponent(token)}`);
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ...json };
  } catch (err) {
    return { valid: false, error: err?.message || "Unable to verify feedback link." };
  }
}

export async function submitGuestFeedback(payload) {
  try {
    const res = await fetch("/api/guest-reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        ...payload,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json?.ok) {
      return json;
    }
    throw new Error(json?.error || `Feedback submission failed (HTTP ${res.status}).`);
  } catch (err) {
    throw new Error(err?.message || "Unable to submit feedback right now.");
  }
}

export async function sendFeedbackInvitationEmail(bookingId) {
  if (!isSupabaseConfigured || !supabase) {
    return { sent: false, error: "Supabase is not configured." };
  }
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      return { sent: false, error: "Staff authentication required." };
    }

    const res = await fetch("/api/guest-reviews", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        action: "send_invitation",
        bookingId,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json?.sent) {
      return json;
    }
    return {
      sent: false,
      error: json?.error || `Invitation API failed (HTTP ${res.status}).`,
    };
  } catch (err) {
    return { sent: false, error: err?.message || "Network error sending feedback invite." };
  }
}

export async function subscribeNewsletter(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail || cleanEmail.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
    throw new Error("Please enter a valid email address.");
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: true,
      localOnly: true,
      message: "Subscribed locally. Connect Supabase keys to persist subscribers.",
    };
  }

  // anon only has INSERT(email) permission on newsletter_subscribers — never chain .select()
  const { error } = await supabase
    .from("newsletter_subscribers")
    .insert({ email: cleanEmail });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: true,
        alreadySubscribed: true,
        message: "This email is already on our seasonal invitation list.",
      };
    }
    throw new Error(error.message || "Could not complete newsletter subscription.");
  }

  return {
    ok: true,
    alreadySubscribed: false,
    message: "You are invited to seasonal Mulberry updates.",
  };
}

function saveBookingLocally(booking) {
  try {
    const existing = getSavedBookings();
    const updated = [booking, ...existing.filter((b) => b.reference !== booking.reference)].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export async function createBooking(payload, options = {}) {
  const activeRooms = Array.isArray(options.rooms) && options.rooms.length ? options.rooms : ROOMS;
  const activeServices = Array.isArray(options.services) && options.services.length ? options.services : SERVICE_CATALOG;

  const bookingMode =
    payload.booking_mode || (payload.room_type ? "both" : "services");
  const isServicesOnly = bookingMode === "services";

  const fieldErrors = validateReservationInput(
    { ...payload, booking_mode: bookingMode },
    activeRooms
  );
  const firstError = Object.values(fieldErrors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  const validServiceIds =
    bookingMode === "room"
      ? []
      : Array.isArray(payload.service_ids)
      ? payload.service_ids.filter((id) => activeServices.some((s) => s.id === id))
      : [];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc("create_booking", {
      p_guest_name: String(payload.guest_name || "").trim(),
      p_email: String(payload.email || "").trim(),
      p_phone: String(payload.phone || "").trim(),
      p_room_type: isServicesOnly ? null : Number(payload.room_type),
      p_check_in: payload.check_in,
      p_check_out: payload.check_out,
      p_guests: Number(payload.guests) || 1,
      p_service_ids: validServiceIds,
      p_notes: String(payload.notes || "").trim(),
      p_message: String(payload.message || "").trim(),
      p_payment_mode: "Pay on Arrival",
    });

    if (error) {
      throw new Error(error.message || "Failed to register reservation in database.");
    }

    if (data) {
      const booking = {
        ...data,
        booking_mode: isServicesOnly ? "services" : bookingMode,
        price_per_night: Number(data.price_per_night),
        room_total: Number(data.room_total),
        service_charges: Number(data.service_charges),
        estimated_total: Number(data.estimated_total),
        extras: Array.isArray(data.extras) ? data.extras : [],
        source: "supabase",
      };
      saveBookingLocally(booking);
      return booking;
    }
  }

  const room = isServicesOnly
    ? null
    : activeRooms.find((r) => Number(r.id) === Number(payload.room_type));
  const guests = Number(payload.guests) || 1;
  const start = new Date(payload.check_in);
  const end = new Date(payload.check_out);
  const nights = isServicesOnly
    ? 1
    : Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
  const room_total = room ? Number(room.price_per_night) * nights : 0;
  const { total: calcServiceCharges, labels: calcExtras } = calculateServicesCost(
    validServiceIds,
    guests,
    activeServices
  );
  const service_charges =
    bookingMode === "room"
      ? 0
      : payload.service_charges !== undefined
      ? Number(payload.service_charges) || 0
      : calcServiceCharges;
  const estimated_total = room_total + service_charges;

  const existing = getSavedBookings();
  const nextId = 1001 + existing.length;
  const dateStamp = getIndiaTodayStr().replace(/-/g, "");
  const randSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const reference = `MB-${dateStamp}-${nextId}-${randSuffix}`;

  const booking = {
    id: nextId,
    reference,
    booking_mode: bookingMode,
    guest_name: payload.guest_name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    room_type: room ? room.id : null,
    room_type_id: room ? room.id : null,
    room_type_name: room ? room.name : "Homestay Services Only",
    price_per_night: room ? room.price_per_night : 0,
    check_in: payload.check_in,
    check_out: payload.check_out,
    nights,
    guests,
    room_total,
    service_charges,
    estimated_total,
    payment_mode: "Pay on Arrival",
    extras: Array.isArray(payload.extras) && payload.extras.length ? payload.extras : calcExtras,
    notes: (payload.notes || "").trim(),
    message: (payload.message || "").trim(),
    status: "Pending Confirmation",
    created_at: new Date().toISOString(),
    qr_verification_code: `${reference}-${payload.guest_name.trim().slice(0, 3).toUpperCase()}`,
    source: "local",
  };

  saveBookingLocally(booking);
  return booking;
}

export function normalizePhoneForWhatsapp(rawPhone) {
  const cleaned = String(rawPhone || "").trim();
  if (!cleaned) return "";
  let digits = cleaned.replace(/\D/g, "");
  if (digits.startsWith("00") && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length < 11 || digits.length > 15) return "";
  return digits;
}

export function canSharePdfFile(file) {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function" || !file) {
    return false;
  }
  try {
    return Boolean(navigator.canShare({ files: [file] }));
  } catch {
    return false;
  }
}

export function buildOwnerWhatsappUrl(booking, formattedTotal) {
  const number = getOwnerWhatsappNumber();
  const isServicesOnly = !booking.room_type_id && !booking.room_type;
  const lines = [
    `*NEW RESERVATION REQUEST — MULBERRY HOMESTAY*`,
    `Reference: ${booking.reference || `#${booking.id}`}`,
    `Status: ${booking.status || "Pending Confirmation"}`,
    `────────────────────────`,
    `Guest Name: ${booking.guest_name}`,
    `Phone: ${booking.phone}`,
    `Email: ${booking.email}`,
    `Booking Option: ${isServicesOnly ? "Homestay Services Only (No Room)" : booking.room_type_name}`,
    isServicesOnly
      ? `Event / Visit Date: ${booking.check_in}`
      : `Check-In: ${booking.check_in} (${HOTEL_INFO.checkIn})`,
    isServicesOnly ? null : `Check-Out: ${booking.check_out} (${HOTEL_INFO.checkOut})`,
    isServicesOnly ? null : `Duration: ${booking.nights} ${booking.nights === 1 ? "Night" : "Nights"}`,
    `Guests: ${booking.guests} ${booking.guests === 1 ? "Guest" : "Guests"}`,
    `Estimated Total: ${formattedTotal || `₹${Number(booking.estimated_total).toLocaleString("en-IN")}`}`,
    `Payment Mode: ${booking.payment_mode || "Pay on Arrival"}`,
    booking.extras?.length ? `Selected Services: ${booking.extras.join(", ")}` : null,
    booking.notes ? `Special Requests: ${booking.notes}` : null,
    `────────────────────────`,
    `Please confirm availability and arrival details.`,
  ].filter(Boolean);

  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildCustomerWhatsappUrl(booking, formattedTotal) {
  const customerDigits = normalizePhoneForWhatsapp(booking.phone);
  const isServicesOnly = !booking.room_type_id && !booking.room_type;
  const text = [
    `Hello ${booking.guest_name},`,
    `Your reservation request at *Mulberry Homestay* has been logged.`,
    `Reference: ${booking.reference || `#${booking.id}`}`,
    `Status: ${booking.status || "Pending Confirmation"}`,
    `Package: ${isServicesOnly ? "Homestay Services Only" : booking.room_type_name}`,
    isServicesOnly
      ? `Visit / Event Date: ${booking.check_in}`
      : `Dates: ${booking.check_in} to ${booking.check_out} (${booking.nights} nights)`,
    `Estimated Total: ${formattedTotal || `₹${Number(booking.estimated_total).toLocaleString("en-IN")}`}`,
    `Location Pin: ${HOTEL_INFO.googleMapsUrl}`,
    `Please keep your downloaded reservation PDF handy.`,
  ].join("\n");

  return `https://wa.me/${customerDigits}?text=${encodeURIComponent(text)}`;
}

export function buildCustomerMailtoUrl(booking, formattedTotal) {
  const subject = encodeURIComponent(
    `${CONTACT_INFO.businessName} Reservation ${booking.reference || `#${booking.id}`} — ${booking.status || "Pending Confirmation"}`
  );
  const body = encodeURIComponent(
    [
      `Dear ${booking.guest_name},`,
      ``,
      `Thank you for your reservation at ${CONTACT_INFO.businessName}.`,
      `Reference: ${booking.reference || `#${booking.id}`}`,
      `Status: ${booking.status || "Pending Confirmation"}`,
      `Room / Package: ${booking.room_type_name}`,
      `Check-In: ${booking.check_in} (${HOTEL_INFO.checkIn})`,
      `Check-Out: ${booking.check_out} (${HOTEL_INFO.checkOut})`,
      `Guests: ${booking.guests} (${booking.nights} nights)`,
      `Estimated Total (Inclusive of applicable taxes): ${formattedTotal || `₹${Number(booking.estimated_total).toLocaleString("en-IN")}`}`,
      `Directions: ${HOTEL_INFO.googleMapsUrl}`,
      ``,
      `Warm regards,`,
      `${CONTACT_INFO.businessName} (${CONTACT_INFO.whatsappDisplay} · ${CONTACT_INFO.email})`,
    ].join("\n")
  );

  return `mailto:${booking.email}?subject=${subject}&body=${body}`;
}

export async function dispatchInvoicePdf({ invoice, invoiceId, pdfBase64, idempotencyKey }) {
  const targetInvoiceId = invoiceId || invoice?.id;
  if (!targetInvoiceId) {
    return {
      sent: false,
      error: "Save and finalize the invoice in Supabase before sending via email.",
    };
  }
  if (!isSupabaseConfigured || !supabase) {
    return {
      sent: false,
      error: "Supabase authentication is not configured.",
    };
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      return {
        sent: false,
        error: "Your staff login session expired. Please sign in again.",
      };
    }

    const res = await fetch("/api/invoice-delivery", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        action: "email",
        invoiceId: targetInvoiceId,
        pdfBase64,
        idempotencyKey,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json?.sent) {
      return {
        sent: true,
        smtpAccepted: Boolean(json.smtpAccepted),
        provider: json.provider || "gmail_smtp",
        messageId: json.messageId || "",
        accepted: Array.isArray(json.accepted) ? json.accepted : [],
        rejected: Array.isArray(json.rejected) ? json.rejected : [],
        recipient: json.recipient || invoice?.guest_email || "",
        invoiceNumber: json.invoiceNumber || invoice?.invoice_number || "",
        filename: json.filename || "",
        note: json.note || "",
      };
    }
    return {
      sent: false,
      error: json?.error || `Email API responded with HTTP ${res.status}.`,
      recipient: json?.recipient || invoice?.guest_email || "",
      invoiceNumber: json?.invoiceNumber || invoice?.invoice_number || "",
    };
  } catch (err) {
    return {
      sent: false,
      error: err?.message || "Network error contacting /api/invoice-delivery.",
    };
  }
}

export async function prepareWhatsappInvoiceShare({
  invoice,
  invoiceId,
  pdfBase64,
  idempotencyKey,
  useWhatsappCloud = true,
}) {
  const targetInvoiceId = invoiceId || invoice?.id;
  if (!targetInvoiceId) {
    return {
      ok: false,
      error: "Save and finalize the invoice in Supabase before sharing securely via WhatsApp.",
    };
  }
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: "Supabase authentication is not configured.",
    };
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      return {
        ok: false,
        error: "Your staff login session expired. Please sign in again.",
      };
    }

    const res = await fetch("/api/invoice-delivery", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        action: "whatsapp",
        invoiceId: targetInvoiceId,
        pdfBase64,
        idempotencyKey,
        useWhatsappCloud,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json?.ok) {
      return json;
    }
    return {
      ok: false,
      error: json?.error || `WhatsApp share preparation failed (HTTP ${res.status}).`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || "Network error preparing WhatsApp invoice link.",
    };
  }
}

export function buildCustomerInvoiceWhatsappMessage(invoice, signedPdfUrl = "") {
  const fmt = (n) =>
    (Number(n) || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return [
    `Dear ${invoice.guest_name},`,
    ``,
    `Greetings from ${CONTACT_INFO.businessName}!`,
    `Please find your invoice for your recent stay.`,
    ``,
    `Invoice No: ${invoice.invoice_number}`,
    `Room: ${invoice.room_type_name}`,
    `Grand Total: ₹${fmt(invoice.grand_total)}`,
    `Amount Paid: ₹${fmt(invoice.amount_received)}`,
    `Balance Due: ₹${fmt(invoice.outstanding_balance)}`,
    ``,
    `Download Invoice:`,
    signedPdfUrl || "(Please attach downloaded PDF)",
    ``,
    `Thank you for choosing ${CONTACT_INFO.businessName}.`,
  ].join("\n");
}

export function buildCustomerInvoiceWhatsappUrl(invoice, _formattedTotal, signedPdfUrl = "") {
  const target = normalizePhoneForWhatsapp(invoice?.guest_phone);
  if (!target) return "";
  const message = buildCustomerInvoiceWhatsappMessage(invoice, signedPdfUrl);
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function buildInvoiceMailtoFallbackUrl(invoice) {
  const subject = encodeURIComponent(
    `Your Stay Invoice | ${CONTACT_INFO.businessName} | ${invoice.invoice_number}`
  );
  const body = encodeURIComponent(
    [
      `Dear ${invoice.guest_name},`,
      ``,
      `Please find your billing summary from ${CONTACT_INFO.businessName}:`,
      `Invoice Number: ${invoice.invoice_number}`,
      `Room Type: ${invoice.room_type_name}`,
      `Check-in: ${invoice.check_in}`,
      `Check-out: ${invoice.check_out}`,
      `Grand Total: ₹${Number(invoice.grand_total || 0).toFixed(2)}`,
      `Amount Paid: ₹${Number(invoice.amount_received || 0).toFixed(2)}`,
      `Balance Due: ₹${Number(invoice.outstanding_balance || 0).toFixed(2)}`,
      ``,
      `Warm Regards,`,
      `${CONTACT_INFO.businessName}`,
      `Email: ${CONTACT_INFO.email} | WhatsApp: ${CONTACT_INFO.whatsappDisplay}`,
    ].join("\n")
  );
  return `mailto:${invoice.guest_email}?subject=${subject}&body=${body}`;
}

export async function dispatchBookingPdf({
  booking,
  pdfBase64,
  filename,
  formattedTotal,
  turnstileToken,
  submissionKey,
}) {
  let serverlessResult = {
    email: { sent: false, reason: "endpoint_unavailable" },
    whatsapp: { sent: false, reason: "endpoint_unavailable" },
    statusCode: 0,
  };

  try {
    const res = await fetch("/api/send-booking-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        booking,
        pdfBase64,
        filename,
        formattedTotal,
        turnstileToken,
        submissionKey,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 429 || res.status === 403 || res.status === 409) {
      throw new Error(json.error || "Security check prevented submission.");
    }
    if (res.ok) {
      serverlessResult = {
        email: json.email || { sent: false, reason: "unknown" },
        whatsapp: json.whatsapp || { sent: false, reason: "unknown" },
        statusCode: res.status,
      };
    }
  } catch (err) {
    if (
      err.message?.includes("rate") ||
      err.message?.includes("Too many") ||
      err.message?.includes("CAPTCHA") ||
      err.message?.includes("Duplicate")
    ) {
      throw err;
    }
  }

  const ejs = getEmailJsConfig();
  if (!serverlessResult.email.sent && ejs.serviceId && ejs.templateId && ejs.publicKey) {
    const base64Bytes = pdfBase64 ? pdfBase64.length : 0;
    const withinEmailJsLimit = base64Bytes > 0 && base64Bytes <= 48_000;
    const attachPdfViaEmailJs = ejs.attachmentSupported && withinEmailJsLimit;

    const templateParams = {
      to_email: booking.email,
      to_name: booking.guest_name,
      customer_name: booking.guest_name,
      customer_email: booking.email,
      contact_number: booking.phone,
      reservation_ref: booking.reference || `#${booking.id}`,
      booking_status: booking.status || "Pending Confirmation",
      room_type: booking.room_type_name,
      check_in_date: booking.check_in,
      check_out_date: booking.check_out,
      duration: `${booking.nights} night(s)`,
      guests_count: String(booking.guests),
      selected_services: booking.extras?.length ? booking.extras.join(", ") : "Standard Check-in",
      special_requests: booking.notes || "None",
      estimated_total: formattedTotal || `INR ${booking.estimated_total}`,
      hotel_name: HOTEL_INFO.name,
      hotel_address: HOTEL_INFO.address,
      hotel_phone: `+${getOwnerWhatsappNumber()}`,
    };

    if (attachPdfViaEmailJs) {
      templateParams[ejs.attachmentVar] = `data:application/pdf;base64,${pdfBase64}`;
    }

    try {
      await emailjs.send(ejs.serviceId, ejs.templateId, templateParams, {
        publicKey: ejs.publicKey,
        limitRate: { id: "mulberry_booking", throttle: 15000 },
      });
      return {
        email: {
          sent: true,
          provider: "emailjs",
          pdfAttached: attachPdfViaEmailJs,
          note: attachPdfViaEmailJs
            ? "Sent via EmailJS with PDF attachment."
            : "Confirmation details sent via EmailJS (PDF attachment requires paid EmailJS plan; PDF downloaded locally).",
        },
        whatsapp: serverlessResult.whatsapp,
      };
    } catch (ejsErr) {
      return {
        email: {
          sent: false,
          provider: "emailjs",
          reason: ejsErr?.text || ejsErr?.message || "emailjs_failed",
        },
        whatsapp: serverlessResult.whatsapp,
      };
    }
  }

  return {
    email: {
      ...serverlessResult.email,
      pdfAttached: Boolean(serverlessResult.email.sent),
    },
    whatsapp: serverlessResult.whatsapp,
  };
}

export function isLiveAiEnabled() {
  return Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim());
}

function buildHotelSystemPrompt() {
  const roomSummary = ROOMS.map(
    (r) =>
      `- ID ${r.id}: ${r.name} | ₹${r.price_per_night}/night | Max ${r.max_guests} guests | ${r.size} | ${r.amenities.join(", ")}`
  ).join("\n");

  const serviceSummary = SERVICE_CATALOG.map(
    (s) => `- ${s.name}: ₹${s.price} (${s.unit}) — ${s.detail}`
  ).join("\n");

  return `You are the helpful Hospitality Concierge AI for ${HOTEL_INFO.name} (a 10-room homestay property) in ${HOTEL_INFO.address}.
Phone / Owner WhatsApp: +${getOwnerWhatsappNumber()}. Check-in: ${HOTEL_INFO.checkIn}, Check-out: ${HOTEL_INFO.checkOut}.

ROOM TARIFFS (PER NIGHT):
${roomSummary}

SERVICES & CHARGES:
${serviceSummary}

FACILITIES & MENU:
- Wi-Fi Available, Parking Facility, Home-Style Meals (weekly breakfast/lunch/dinner menu including Kumaoni Bhatt & Gahat dal, Aloo Ke Gutke, parathas, paneer), Swimming Pool Access (₹150/person on demand), Guests Self Kitchen (inside 1 BHK & 2 BHK Family Rooms), and Party/Conference Hall.
- Jim Corbett Safari Zones near Ramnagar: Dhikala (18 km), Bijrani (12 km), Jhirna (16 km, open year-round), Durga Devi (28 km).

STYLE RULES:
- Concise (2–4 sentences), calm, helpful, accurate. Recommend exact room rates by guest count and mention Guests Self Kitchen for Family BHK options.`;
}

function extractConversationContext(history) {
  const combined = history.map((m) => m.text).join(" ").toLowerCase();
  const guestsMatch = combined.match(/(\d+)\s*(guests?|people|persons?|adults?|members?)/);
  const nightsMatch = combined.match(/(\d+)\s*(nights?|days?)/);

  let guests = guestsMatch ? Number(guestsMatch[1]) : null;
  if (!guests && /\b(couple|two of us|honeymoon|anniversary)\b/.test(combined)) guests = 2;
  if (!guests && /\bfamily\b/.test(combined)) guests = 4;

  const nights = nightsMatch ? Number(nightsMatch[1]) : null;

  let recommendedRoom = null;
  if (combined.includes("2 bhk") || (guests && guests >= 5)) recommendedRoom = ROOMS[1];
  else if (combined.includes("1 bhk") || combined.includes("kitchen") || (guests && guests >= 3)) recommendedRoom = ROOMS[0];
  else if (combined.includes("sharing") || combined.includes("solo") || combined.includes("800")) recommendedRoom = ROOMS[5];
  else if (combined.includes("basic") || combined.includes("2000")) recommendedRoom = ROOMS[4];
  else if (combined.includes("without a.c") || combined.includes("non ac") || combined.includes("3000")) recommendedRoom = ROOMS[3];
  else if (combined.includes("a.c") || combined.includes("deluxe") || guests === 2) recommendedRoom = ROOMS[2];

  return { guests, nights, recommendedRoom };
}

function buildSmartActions(query, context, formatPrice) {
  const actions = [];
  if (context.recommendedRoom) {
    actions.push({
      type: "prefill_room",
      label: `Reserve ${context.recommendedRoom.name}`,
      roomId: context.recommendedRoom.id,
      guests: context.guests || 2,
    });
  } else if (/book|reserve|stay|room|suite|price|tariff|bhk/.test(query)) {
    actions.push({
      type: "scroll",
      target: "reservation",
      label: "Open Reservation Form",
    });
  }

  if (/safari|tiger|corbett|dhikala|bijrani|jhirna/.test(query)) {
    actions.push({
      type: "scroll_tab",
      target: "experiences",
      tab: "safaris",
      label: "View Safari Zones",
    });
  }

  const ownerWa = getOwnerWhatsappNumber();
  const est =
    context.recommendedRoom && context.nights
      ? ` (~${formatPrice ? formatPrice(context.recommendedRoom.price_per_night * context.nights) : `₹${(context.recommendedRoom.price_per_night * context.nights).toLocaleString("en-IN")}`})`
      : "";
  const waText = [
    "Hello Mulberry Homestay Owner,",
    context.recommendedRoom ? `I am inquiring about ${context.recommendedRoom.name}${est}.` : "I would like to inquire about booking a stay.",
    context.guests ? `Guests: ${context.guests}` : null,
    context.nights ? `Duration: ${context.nights} nights` : null,
  ]
    .filter(Boolean)
    .join(" ");

  actions.push({
    type: "whatsapp",
    label: "Message Owner on WhatsApp",
    url: `https://wa.me/${ownerWa}?text=${encodeURIComponent(waText)}`,
  });

  return actions;
}

function localDynamicConcierge(history, formatPrice) {
  const latest = history[history.length - 1]?.text || "";
  const query = latest.trim().toLowerCase();
  const ctx = extractConversationContext(history);
  const fmt = (inr) => (formatPrice ? formatPrice(inr) : `₹${Number(inr).toLocaleString("en-IN")}`);

  let reply = "";

  if (!query) {
    reply =
      "Namaste from Mulberry Homestay. Ask me about our Family 1/2 BHK suites with self-kitchen, AC/Non-AC single rooms, swimming pool, party hall rates, or Corbett safaris.";
  } else if (/(pool|swim)/.test(query)) {
    reply = `Yes, we have an indoor Swimming Pool available on demand at ${fmt(150)} per person. You can add swimming pool access directly in the Reservation Form.`;
  } else if (/(party|kitty|birthday|conference|event|meeting|hall)/.test(query)) {
    reply = `We offer dedicated event spaces: Party Room (${fmt(3000)}), Kitty Party (${fmt(3000)}), Birthday Setup (${fmt(2500)}), and Conference Room (${fmt(5000)}). Select any of these under Services when reserving!`;
  } else if (/(kitchen|cook|self|bhk)/.test(query)) {
    reply = `Both our **Family Room (1 BHK)** (${fmt(4500)}/night) and **Family Room (2 BHK)** (${fmt(7000)}/night) include a private living hall and **Guests Self Kitchen**, ideal for families wanting to prepare their own meals.`;
  } else if (/(july|august|september|monsoon|rain)/.test(query)) {
    reply =
      "During monsoon months (July–September), Jhirna Eco-Tourism Zone (16 km away) stays open year-round for wildlife safaris even when Dhikala closes.";
  } else if (/(safari|tiger|corbett|permit|dhikala|bijrani|jhirna|durga)/.test(query)) {
    reply =
      "We sit 15 minutes from Corbett's Ramnagar gates (Dhikala 18 km, Bijrani 12 km, Jhirna 16 km year-round, Durga Devi 28 km). We assist with 4x4 safari permit bookings.";
  } else if (/(food|dining|dinner|breakfast|lunch|meal|menu|thali|paratha)/.test(query)) {
    reply =
      "We serve wholesome home-style meals on a weekly Monday–Sunday menu (parathas, chole puri, Kumaoni bhatt/gahat dal, aloo ke gutke, paneer, and roti) in our terrace and dining hall.";
  } else if (/(reach|location|map|direction|airport|delhi|pantnagar|train|parking)/.test(query)) {
    reply =
      `Mulberry Homestay is in Bailpokhra, Ramnagar (15 mins from Ramnagar station) with dedicated gated on-site parking. Pantnagar Airport is ~78 km away and Delhi is ~245 km via NH9. Exact Google Maps pin: ${HOTEL_INFO.googleMapsUrl}`;
  } else if (/(price|cost|tariff|rate|how much|room|suite|bed|guest|family|stay|night|book|reserve)/.test(query)) {
    if (ctx.recommendedRoom) {
      const r = ctx.recommendedRoom;
      if (ctx.nights) {
        const total = r.price_per_night * ctx.nights;
        reply = `For ${ctx.guests ? `${ctx.guests} guest(s) and ` : ""}${ctx.nights} night(s), I recommend **${r.name}** (${fmt(r.price_per_night)}/night, max ${r.max_guests} guests). Estimated room total is **${fmt(total)}**.`;
      } else {
        reply = `We recommend **${r.name}** (${r.size}, max ${r.max_guests} guests) at ${fmt(r.price_per_night)}/night. Share your nights count for a total quote or tap Reserve below!`;
      }
    } else {
      reply = `Our room tariffs: Single Bed Sharing (${fmt(800)}), Basic Non-AC (${fmt(2000)}), Classic Non-AC (${fmt(3000)}), Deluxe AC (${fmt(4000)}), Family 1 BHK + Kitchen (${fmt(4500)}), and Family 2 BHK + Kitchen (${fmt(7000)}) per night.`;
    }
  } else if (/(whatsapp|owner|call|phone|contact)/.test(query)) {
    reply = `You can contact the owner directly on WhatsApp (+${getOwnerWhatsappNumber()}) or submit the Reservation Form to download your PDF folio and dispatch details.`;
  } else {
    reply =
      "I am happy to help plan your Mulberry Homestay stay! Ask about Family 1/2 BHK rooms with kitchen, AC/Non-AC rooms, swimming pool, event rooms, weekly menu, or Corbett safaris.";
  }

  return {
    reply,
    source: "concierge-engine",
    actions: buildSmartActions(query, ctx, formatPrice),
  };
}

export async function askConcierge(history, { formatPrice } = {}) {
  const safeHistory = Array.isArray(history)
    ? history
    : [{ sender: "user", text: String(history || "") }];

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  const latestQuery = safeHistory[safeHistory.length - 1]?.text?.toLowerCase() || "";
  const ctx = extractConversationContext(safeHistory);

  if (apiKey) {
    try {
      const contents = safeHistory
        .filter((m) => m.text?.trim())
        .map((m) => ({
          role: m.sender === "user" ? "user" : "model",
          parts: [{ text: m.text }],
        }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: buildHotelSystemPrompt() }],
            },
            contents,
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: 320,
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            reply: text,
            source: "gemini",
            actions: buildSmartActions(latestQuery, ctx, formatPrice),
          };
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return localDynamicConcierge(safeHistory, formatPrice);
}

export const ATTRACTIONS_ORIGIN_ADDRESS =
  "Mulberry Homestay, Devi Mandir Road, Bail Pokhra, Uttarakhand 263140, India";

export const ATTRACTIONS = [
  {
    id: 1,
    name: "Kainchi Dham",
    description:
      "Serene Himalayan temple and ashram founded by Neem Karoli Baba in a pine-clad valley beside a gentle mountain stream along the Nainital–Almora highway.",
    category: "Spiritual & Heritage",
    distance_km: 63.6,
    duration_minutes: 118,
    duration_note: "approx. 1 hour 58 minutes",
    destination_address:
      "Shree Kainchi Hanuman Mandir and Ashram, Kainchi, Bhowali Range, Uttarakhand 263132, India",
    google_place_id: "",
    image_url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Kainchi_Dham_Nainital.jpg?width=1200",
    fallback_image: "/images/homestay-exterior.webp",
    highlights: ["Neem Karoli Baba Ashram", "Morning & Evening Aarti", "Scenic Mountain Valley Drive"],
    is_active: true,
    display_order: 1,
  },
  {
    id: 2,
    name: "Jim Corbett Tiger Reserve",
    description:
      "India's oldest and most celebrated national park, home to Bengal tigers, wild elephants, gharials, and iconic safari zones including Bijrani, Dhikala, and Jhirna.",
    category: "Wildlife & Safari",
    distance_km: 16.9,
    duration_minutes: 24,
    duration_note: "approx. 24 minutes to the reserve office",
    destination_address:
      "Jim Corbett Tiger Reserve Office, Ramnagar, Nainital District, Uttarakhand 244715, India",
    google_place_id: "",
    image_url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Elephants_Grass_Sal_Dhikala_Corbett_Reserve_Dec2019_R16_02266.jpg?width=1200",
    fallback_image: "/images/hotel-exterior.webp",
    highlights: ["Jeep & Canter Safaris", "Bengal Tiger & Wild Elephants", "Permit Office at Ramnagar"],
    is_active: true,
    display_order: 2,
  },
  {
    id: 3,
    name: "Nainital / Naini Lake",
    description:
      "Iconic emerald-green crescent mountain lake surrounded by pine-draped peaks, Mall Road promenade cafes, Naina Devi Temple, and classic wooden rowboats.",
    category: "Hill Station & Lakes",
    distance_km: 46.2,
    duration_minutes: 79,
    duration_note: "approx. 1 hour 19 minutes",
    destination_address:
      "Naini Lake, Mallital, Nainital, Uttarakhand 263002, India",
    google_place_id: "",
    image_url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Naini_Lake_Nainital.jpg?width=1200",
    fallback_image: "/images/dining-terrace.webp",
    highlights: ["Lake Boating & Promenade", "Mall Road & Snow View", "Cool Hilltop Weather"],
    is_active: true,
    display_order: 3,
  },
  {
    id: 4,
    name: "Garjiya Devi Temple",
    description:
      "Revered hilltop shrine perched dramatically atop a sacred rock island in the middle of the flowing Kosi River amid forested foothills.",
    category: "Spiritual & Heritage",
    distance_km: 29.8,
    duration_minutes: 49,
    duration_note: "approx. 49 minutes",
    destination_address:
      "Garjiya Devi Temple, Garjiya Village, NH-309, Ramnagar, Uttarakhand 244715, India",
    google_place_id: "",
    image_url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Garjiya_Temple_sitting_atop_a_lone_hill._-_Ramnagar.jpg?width=1200",
    fallback_image: "/images/suite-serene.webp",
    highlights: ["Sacred Rock Shrine", "Kosi River Crossing", "Panoramic Valley Views"],
    is_active: true,
    display_order: 4,
  },
  {
    id: 5,
    name: "Corbett Falls",
    description:
      "Refreshing 20-meter natural waterfall tucked inside dense sal and bamboo forest near Kaladhungi, ideal for peaceful morning walks and photography.",
    category: "Waterfalls & Nature",
    distance_km: 10.2,
    duration_minutes: 11,
    duration_note: "approx. 11 minutes",
    destination_address:
      "Corbett Falls, Nayagaon, Kaladhungi-Ramnagar Highway, Uttarakhand 263140, India",
    google_place_id: "",
    image_url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Corbett_Falls,_Uttarakhand_1.jpg?width=1200",
    fallback_image: "/images/swimming-pool.webp",
    highlights: ["20-Meter Forest Cascade", "Short Easy Nature Trail", "Closest Scenic Stop (11 mins)"],
    is_active: true,
    display_order: 5,
  },
  {
    id: 6,
    name: "Jim Corbett Museum, Kaladhungi",
    description:
      "Historic winter bungalow of conservationist Jim Corbett in Chhoti Haldwani, preserving letters, rare photographs, personal artifacts, and village heritage.",
    category: "Museum & History",
    distance_km: 13.7,
    duration_minutes: 17,
    duration_note: "approx. 17 minutes",
    destination_address:
      "Jim Corbett Museum, Chhoti Haldwani, Kaladhungi, Uttarakhand 263140, India",
    google_place_id: "",
    image_url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Corbett_House_at_Kaladhungi.png?width=1200",
    fallback_image: "/images/courtyard-parking.webp",
    highlights: ["Heritage Colonial Bungalow", "Corbett Conservation Archives", "Chhoti Haldwani Trail"],
    is_active: true,
    display_order: 6,
  },
];

export function formatAttractionDuration(minutes) {
  const mins = Math.max(1, Number(minutes) || 0);
  if (mins < 60) return `${mins} minutes`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  const hrLabel = hrs === 1 ? "1 hour" : `${hrs} hours`;
  if (!rem) return hrLabel;
  return `${hrLabel} ${rem} ${rem === 1 ? "minute" : "minutes"}`;
}

export function buildAttractionDirectionsUrl(attraction) {
  const origin = encodeURIComponent(ATTRACTIONS_ORIGIN_ADDRESS);
  const dest = encodeURIComponent(attraction?.destination_address || attraction?.name || "");
  let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`;
  if (attraction?.google_place_id && String(attraction.google_place_id).trim()) {
    url += `&destination_place_id=${encodeURIComponent(String(attraction.google_place_id).trim())}`;
  }
  return url;
}

export function buildAttractionMapEmbedUrl(attraction) {
  const query = attraction
    ? attraction.destination_address || attraction.name
    : ATTRACTIONS_ORIGIN_ADDRESS;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
}

export function buildSightseeingWhatsappUrl(attractionName = "") {
  const number = getOwnerWhatsappNumber();
  const text = attractionName
    ? `Hello Mulberry Homestay Desk, we would like sightseeing assistance and cab/safari guidance to visit *${attractionName}* from Mulberry Homestay.`
    : `Hello Mulberry Homestay Desk, we would like sightseeing guidance and local cab assistance for nearby attractions around Bail Pokhra & Ramnagar.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export async function fetchAttractions(fallback = ATTRACTIONS) {
  if (!isSupabaseConfigured || !supabase) return fallback;
  try {
    const { data, error } = await supabase
      .from("attractions")
      .select(
        "id, name, description, category, distance_km, duration_minutes, destination_address, google_place_id, image_url, is_active, display_order, created_at"
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("id", { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) return fallback;
    return data.map((row) => ({
      ...row,
      distance_km: Number(row.distance_km),
      duration_minutes: Number(row.duration_minutes),
      fallback_image: "/images/homestay-exterior.webp",
    }));
  } catch {
    return fallback;
  }
}

export async function submitBookingEnquiry(payload) {
  const res = await fetch("/api/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || "Unable to submit your enquiry right now.");
    err.status = res.status;
    err.duplicateReference = data?.duplicateReference || "";
    throw err;
  }
  return data;
}

export async function convertEnquiryToBooking({
  enquiryId,
  guestEmail,
  roomTypeId,
  checkIn,
  checkOut,
  guests,
  roomId = null,
  serviceIds = [],
  notes = "",
  initialStatus = "Pending Confirmation",
  includeRoomCharge = true,
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase is not configured.");
  }
  const { data, error } = await supabase.rpc("convert_enquiry_to_booking", {
    p_enquiry_id: Number(enquiryId),
    p_guest_email: String(guestEmail || "").trim(),
    p_room_type_id: roomTypeId ? Number(roomTypeId) : null,
    p_check_in: checkIn,
    p_check_out: checkOut,
    p_guests: Number(guests || 2),
    p_room_id: roomId ? Number(roomId) : null,
    p_service_ids: Array.isArray(serviceIds) ? serviceIds : [],
    p_notes: String(notes || "").trim(),
    p_initial_status: initialStatus,
    p_include_room_charge: Boolean(includeRoomCharge),
  });
  if (error) {
    throw new Error(error.message || "Failed to convert enquiry to reservation.");
  }
  return data;
}
