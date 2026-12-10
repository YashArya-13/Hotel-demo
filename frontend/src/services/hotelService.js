import emailjs from "@emailjs/browser";

const STORAGE_KEY = "mulberry_reservations_v1";

export const HOTEL_INFO = {
  name: "Mulberry Hotel & Private Reserve",
  address: "Bailpokhra, Ramnagar, Nainital District, Uttarakhand 244715, India",
  phone: "+91 95488 14363",
  email: "concierge@mulberryhotel.com",
  checkIn: "2:00 PM",
  checkOut: "11:00 AM",
};

export function getOwnerWhatsappNumber() {
  const raw =
    import.meta.env.VITE_OWNER_WHATSAPP ||
    import.meta.env.VITE_HOTEL_WHATSAPP ||
    "919548814363";
  return raw.replace(/\D/g, "");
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
    name: "Deluxe Garden Room",
    description:
      "Spacious and peaceful room overlooking lush garden landscapes, featuring a private balcony and handcrafted wooden furnishings.",
    price_per_night: 3500.0,
    max_guests: 2,
    image_url: "/images/suite-deluxe.jpg",
    amenities: [
      "King Bed",
      "Garden View",
      "Air Conditioning",
      "Free High-Speed Wi-Fi",
      "Balcony",
      "Tea/Coffee Maker",
    ],
    category: "Garden View",
    size: "520 sq. ft.",
  },
  {
    id: 2,
    name: "Executive Forest View Suite",
    description:
      "An expansive suite offering panoramic views of the Ramnagar forest canopy, separate living area, and premium bath amenities.",
    price_per_night: 5500.0,
    max_guests: 3,
    image_url: "/images/suite-serene.jpg",
    amenities: [
      "King Bed + Daybed",
      "Forest View",
      "Living Area",
      "Mini Bar",
      "Complimentary Breakfast",
      "Smart TV",
    ],
    category: "Forest Suite",
    size: "820 sq. ft.",
  },
  {
    id: 3,
    name: "Mulberry Family Villa",
    description:
      "Two-bedroom retreat ideal for families and small groups, featuring an outdoor patio, bonfire access, and home-style comforts.",
    price_per_night: 8500.0,
    max_guests: 5,
    image_url: "/images/hotel-exterior.jpg",
    amenities: [
      "2 Bedrooms",
      "Private Patio",
      "Bonfire Access",
      "Dining Area",
      "2 En-suite Bathrooms",
      "Room Service",
    ],
    category: "Private Villa",
    size: "1,450 sq. ft.",
  },
  {
    id: 4,
    name: "Classic Comfort Room",
    description:
      "Cozy and tranquil sanctuary designed for solo travelers or couples seeking a quiet base after exploring Ramnagar.",
    price_per_night: 2800.0,
    max_guests: 2,
    image_url: "/images/suite-classic.jpg",
    amenities: [
      "Queen Bed",
      "En-suite Shower",
      "Work Desk",
      "Complimentary Water",
      "Daily Housekeeping",
    ],
    category: "Classic Room",
    size: "410 sq. ft.",
  },
];

export function resolveRoomImage(room) {
  const url = room?.image_url;
  if (url && !url.includes("unsplash.com")) {
    return url;
  }
  const name = (room?.name || "").toLowerCase();
  if (name.includes("villa")) return "/images/hotel-exterior.jpg";
  if (name.includes("suite") || name.includes("executive")) return "/images/suite-serene.jpg";
  if (name.includes("classic") || name.includes("comfort")) return "/images/suite-classic.jpg";
  return "/images/suite-deluxe.jpg";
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

export function validateReservationInput(payload) {
  const errors = {};
  const todayStr = new Date().toISOString().slice(0, 10);

  const name = String(payload.guest_name || "").trim();
  if (name.length < 2 || name.length > 100) {
    errors.guest_name = "Please enter your full name (2–100 characters).";
  }

  const email = String(payload.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = "Please enter a valid customer email address.";
  }

  const phoneDigits = String(payload.phone || "").replace(/\D/g, "");
  if (phoneDigits.length < 8 || phoneDigits.length > 15) {
    errors.phone = "Please enter a valid contact number (8–15 digits).";
  }

  const room = ROOMS.find((r) => Number(r.id) === Number(payload.room_type));
  if (!room) {
    errors.room_type = "Please select an available sanctuary suite.";
  }

  if (!payload.check_in || payload.check_in < todayStr) {
    errors.check_in = "Check-in date cannot be in the past.";
  }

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

  const guests = Number(payload.guests) || 0;
  if (guests < 1) {
    errors.guests = "At least 1 guest is required.";
  } else if (room && guests > room.max_guests) {
    errors.guests = `${room.name} accommodates up to ${room.max_guests} guests.`;
  }

  if (String(payload.notes || "").length > 1000) {
    errors.notes = "Special requests must be under 1,000 characters.";
  }

  return errors;
}

export function createBooking(payload) {
  const fieldErrors = validateReservationInput(payload);
  const firstError = Object.values(fieldErrors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  const room = ROOMS.find((r) => Number(r.id) === Number(payload.room_type));
  const guests = Number(payload.guests) || 1;
  const start = new Date(payload.check_in);
  const end = new Date(payload.check_out);
  const nights = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
  const estimated_total = Number(room.price_per_night) * nights;

  const existing = getSavedBookings();
  const nextId = 1001 + existing.length;
  const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const reference = `MB-${dateStamp}-${nextId}-${randSuffix}`;

  const booking = {
    id: nextId,
    reference,
    guest_name: payload.guest_name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    room_type: room.id,
    room_type_name: room.name,
    price_per_night: room.price_per_night,
    check_in: payload.check_in,
    check_out: payload.check_out,
    nights,
    guests,
    estimated_total,
    payment_mode: payload.payment_mode || "Pay on Arrival",
    extras: Array.isArray(payload.extras) ? payload.extras : [],
    notes: (payload.notes || "").trim(),
    message: (payload.message || "").trim(),
    status: "Pending Confirmation",
    created_at: new Date().toISOString(),
    qr_verification_code: `${reference}-${payload.guest_name.trim().slice(0, 3).toUpperCase()}`,
  };

  try {
    const updated = [booking, ...existing].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }

  return booking;
}

export function normalizePhoneForWhatsapp(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildOwnerWhatsappUrl(booking, formattedTotal) {
  const number = getOwnerWhatsappNumber();
  const lines = [
    `*NEW RESERVATION REQUEST — MULBERRY HOTEL*`,
    `Reference: ${booking.reference || `#${booking.id}`}`,
    `Status: ${booking.status || "Pending Confirmation"}`,
    `────────────────────────`,
    `Guest Name: ${booking.guest_name}`,
    `Phone: ${booking.phone}`,
    `Email: ${booking.email}`,
    `Suite / Villa: ${booking.room_type_name}`,
    `Check-In: ${booking.check_in} (${HOTEL_INFO.checkIn})`,
    `Check-Out: ${booking.check_out} (${HOTEL_INFO.checkOut})`,
    `Duration: ${booking.nights} ${booking.nights === 1 ? "Night" : "Nights"}`,
    `Guests: ${booking.guests} ${booking.guests === 1 ? "Guest" : "Guests"}`,
    `Estimated Total: ${formattedTotal || `₹${Number(booking.estimated_total).toLocaleString("en-IN")}`}`,
    `Payment Mode: ${booking.payment_mode || "Pay on Arrival"}`,
    booking.extras?.length ? `Selected Services: ${booking.extras.join(", ")}` : null,
    booking.notes ? `Special Requests: ${booking.notes}` : null,
    `────────────────────────`,
    `Please confirm availability and send confirmation.`,
  ].filter(Boolean);

  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildCustomerWhatsappUrl(booking, formattedTotal) {
  const customerDigits = normalizePhoneForWhatsapp(booking.phone);
  const text = [
    `Hello ${booking.guest_name},`,
    `Your reservation request at *Mulberry Hotel & Private Reserve* has been logged.`,
    `Reference: ${booking.reference || `#${booking.id}`}`,
    `Status: ${booking.status || "Pending Confirmation"}`,
    `Suite: ${booking.room_type_name}`,
    `Dates: ${booking.check_in} to ${booking.check_out} (${booking.nights} nights)`,
    `Estimated Total: ${formattedTotal || `₹${Number(booking.estimated_total).toLocaleString("en-IN")}`}`,
    `Please keep your downloaded reservation PDF handy.`,
  ].join("\n");

  return `https://wa.me/${customerDigits}?text=${encodeURIComponent(text)}`;
}

export function buildCustomerMailtoUrl(booking, formattedTotal) {
  const subject = encodeURIComponent(
    `Mulberry Hotel Reservation ${booking.reference || `#${booking.id}`} — ${booking.status || "Pending Confirmation"}`
  );
  const body = encodeURIComponent(
    [
      `Dear ${booking.guest_name},`,
      ``,
      `Thank you for your reservation at Mulberry Hotel & Private Reserve.`,
      `Reference: ${booking.reference || `#${booking.id}`}`,
      `Status: ${booking.status || "Pending Confirmation"}`,
      `Suite / Villa: ${booking.room_type_name}`,
      `Check-In: ${booking.check_in} (${HOTEL_INFO.checkIn})`,
      `Check-Out: ${booking.check_out} (${HOTEL_INFO.checkOut})`,
      `Guests: ${booking.guests} (${booking.nights} nights)`,
      `Estimated Total: ${formattedTotal || `₹${Number(booking.estimated_total).toLocaleString("en-IN")}`}`,
      ``,
      `Warm regards,`,
      `Mulberry Hotel Concierge (+${getOwnerWhatsappNumber()})`,
    ].join("\n")
  );

  return `mailto:${booking.email}?subject=${subject}&body=${body}`;
}

/**
 * Primary delivery orchestrator:
 * 1. Tries secure Vercel serverless function (/api/send-booking-pdf) first (keeps credentials private, bypasses EmailJS size/plan limits, verifies CAPTCHA + rate limit + origin).
 * 2. If serverless email is unconfigured and EmailJS VITE_* env vars are set, sends via @emailjs/browser (attaching PDF base64 only when VITE_EMAILJS_ATTACHMENT_SUPPORTED === "true" and within EmailJS's 50KB JSON limit).
 */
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
    if (err.message?.includes("rate") || err.message?.includes("Too many") || err.message?.includes("CAPTCHA") || err.message?.includes("Duplicate")) {
      throw err;
    }
  }

  // Fallback / Optional Client EmailJS Integration if serverless email wasn't sent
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
      selected_services: booking.extras?.length ? booking.extras.join(", ") : "Standard Sanctuary Arrival",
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
        limitRate: {
          id: "mulberry_booking",
          throttle: 15000,
        },
      });
      return {
        email: {
          sent: true,
          provider: "emailjs",
          pdfAttached: attachPdfViaEmailJs,
          note: attachPdfViaEmailJs
            ? "Sent via EmailJS with PDF attachment."
            : "Confirmation details sent via EmailJS (PDF attachment requires a paid EmailJS attachment plan / <50KB payload; PDF downloaded locally).",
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
      `- ID ${r.id}: ${r.name} | ₹${r.price_per_night}/night | Max ${r.max_guests} guests | ${r.size} | Amenities: ${r.amenities.join(", ")}`
  ).join("\n");

  return `You are the warm, articulate Hospitality Concierge AI for ${HOTEL_INFO.name} in ${HOTEL_INFO.address}.
Direct Phone: ${HOTEL_INFO.phone}. Owner WhatsApp: +${getOwnerWhatsappNumber()}.
Check-in: ${HOTEL_INFO.checkIn}, Check-out: ${HOTEL_INFO.checkOut}.

SUITES & RATES:
${roomSummary}

CORBETT SAFARI ZONES:
- Dhikala Zone (18 km, 25 mins, open 15 Nov–15 Jun, Dawn 5:45 AM / Dusk 2:30 PM)
- Bijrani Zone (12 km, 15 mins, open 15 Oct–30 Jun, Dawn 6:00 AM / Dusk 2:30 PM)
- Jhirna Zone (16 km, 20 mins, open year-round including monsoon)
- Durga Devi Zone (28 km, 38 mins, open 15 Nov–15 Jun, river & birding)

DINING & ROUTES:
- In-house modular kitchen serves fresh Kumaoni, North Indian, and continental meals plus packed 5:30 AM safari breakfast boxes.
- Ramnagar Railway Station: 15 mins away. Pantnagar Airport: 78 km (~1.5 hrs). New Delhi: 245 km (~5 hrs via NH9).

STYLE RULES:
- Keep answers concise (2–4 sentences), calm, helpful, and Soneva-style warm.
- Suggest specific suites by guest count and calculate exact totals if nights are given.
- Never invent facilities we do not have (do not promise swimming pools unless mentioned).
- Encourage booking in the Reservation section or messaging Owner WhatsApp when ready.`;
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
  if (combined.includes("villa") || (guests && guests >= 4)) recommendedRoom = ROOMS[2];
  else if (combined.includes("executive") || (guests && guests === 3)) recommendedRoom = ROOMS[1];
  else if (combined.includes("classic") || combined.includes("budget")) recommendedRoom = ROOMS[3];
  else if (combined.includes("deluxe") || guests === 2) recommendedRoom = ROOMS[0];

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
  } else if (/book|reserve|stay|room|suite|price|tariff/.test(query)) {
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
    "Hello Mulberry Hotel Owner,",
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
    reply = "Namaste from Mulberry Hotel & Private Reserve. Ask me about suite rates, Corbett safari seasons, kitchen meals, or routes from Delhi.";
  } else if (/(july|august|september|monsoon|rain)/.test(query)) {
    reply =
      "During monsoon months (July–September), Dhikala and Bijrani remain closed, while Jhirna Eco-Tourism Zone stays open year-round for wildlife safaris (16 km, ~20 mins from Mulberry). Would you like us to reserve a suite and arrange a Jhirna jeep permit?";
  } else if (/(safari|tiger|corbett|permit|dhikala|bijrani|jhirna|durga)/.test(query)) {
    reply =
      "We are 15 minutes from Corbett's Ramnagar gates. Morning (5:45 AM) and afternoon (2:30 PM) jeep safaris run across Dhikala, Bijrani, Jhirna (open year-round), and Durga Devi. We arrange permits and pack early 5:30 AM breakfast boxes from our kitchen.";
  } else if (/(reach|location|airport|delhi|pantnagar|train|station|drive|distance|map|how to)/.test(query)) {
    reply =
      "Mulberry Hotel is in Bailpokhra, Ramnagar (15 mins from Ramnagar railway station). From New Delhi it is a ~5-hour drive via NH9 (245 km); Pantnagar Airport is 78 km (~1.5 hrs). Private chauffeur pickups can be added when you book.";
  } else if (/(food|dining|kitchen|dinner|breakfast|lunch|meal|veg|jain|tea|snacks|cook)/.test(query)) {
    reply =
      "Our modern in-house modular kitchen prepares fresh Kumaoni specialties, comforting North Indian curries, vegetarian/custom family meals, and continental breakfasts (7:30 AM–10:30 AM), served indoors or outdoors on the lawn.";
  } else if (/(check-in|check in|checkout|check out|timing|early|late)/.test(query)) {
    reply =
      "Check-in begins at 2:00 PM and check-out is at 11:00 AM. Early arrival and late check-out are accommodated whenever suite occupancy allows.";
  } else if (/(price|cost|tariff|rate|how much|room|suite|villa|guest|family|couple|stay|night|book|reserve)/.test(query)) {
    if (ctx.recommendedRoom) {
      const r = ctx.recommendedRoom;
      if (ctx.nights) {
        const total = r.price_per_night * ctx.nights;
        reply = `For ${ctx.guests ? `${ctx.guests} guests and ` : ""}${ctx.nights} night(s), I recommend the **${r.name}** (${fmt(r.price_per_night)}/night, max ${r.max_guests} guests). Estimated total is **${fmt(total)}** with Pay on Arrival. Click below to pre-fill your folio or message the owner directly.`;
      } else {
        reply = `For ${ctx.guests ? `${ctx.guests} guests` : "your stay"}, the **${r.name}** (${r.size}, max ${r.max_guests} guests) is ${fmt(r.price_per_night)}/night. Tell me how many nights you plan to stay for an exact folio total, or click below to reserve!`;
      }
    } else {
      reply = `Our nightly tariffs are Classic Comfort Room (${fmt(2800)}), Deluxe Garden Room (${fmt(3500)}), Executive Forest View Suite (${fmt(5500)}), and 2-Bedroom Family Villa (${fmt(8500)}). Tell me your group size and nights and I will recommend the best fit.`;
    }
  } else if (/(whatsapp|owner|call|phone|contact|talk|manager)/.test(query)) {
    reply = `You can reach the hotel owner & front desk directly on WhatsApp (+${getOwnerWhatsappNumber()}) or call ${HOTEL_INFO.phone}. Submitting the Reservation Form also forwards all your stay details straight to the owner's WhatsApp.`;
  } else if (/(pet|dog|cat)/.test(query)) {
    reply =
      "Well-behaved pets can be hosted in select ground-floor wings by prior arrangement with management—please message the owner on WhatsApp before booking.";
  } else {
    reply =
      "I would love to help plan your Ramnagar stay. Let me know how many guests are traveling, your dates, or whether you'd like Corbett safari permits, kitchen meal details, or direct owner WhatsApp assistance.";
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
      // Fall through cleanly to local dynamic concierge engine
    }
  }

  return localDynamicConcierge(safeHistory, formatPrice);
}
