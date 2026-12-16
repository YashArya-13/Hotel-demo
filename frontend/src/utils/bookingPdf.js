import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { HOTEL_INFO, getOwnerWhatsappNumber } from "../services/hotelService";
import { CONTACT_INFO, getWebsiteUrl } from "../config/contactConfig";

/**
 * Generates a branded A4 Reservation PDF in Mulberry's black, forest-green, and gold palette.
 * Returns { filename, blob, dataUri, base64, byteSize, file, download }.
 */
export function generateBookingPdf(booking, formattedTotal) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentW = pageW - margin * 2;

  // Color tokens: Obsidian Black, Forest Green, Metallic Gold, Warm Ivory
  const BLACK = [10, 13, 11];
  const FOREST = [27, 46, 34];
  const FOREST_SOFT = [240, 244, 241];
  const GOLD = [212, 182, 126];
  const GOLD_DARK = [148, 114, 67];
  const IVORY = [250, 248, 244];
  const INK = [26, 33, 29];
  const MUTED = [90, 98, 92];

  // Top Header: Obsidian Black with Forest-Green accent & Gold hairline
  doc.setFillColor(...BLACK);
  doc.rect(0, 0, pageW, 44, "F");
  doc.setFillColor(...FOREST);
  doc.rect(0, 44, pageW, 4, "F");
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.6);
  doc.line(0, 48, pageW, 48);

  // Drawn Brand Logo Crest (matching /public/logo.svg in forest-green & gold)
  const logoX = margin + 9;
  const logoY = 22;
  doc.setFillColor(...FOREST);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.circle(logoX, logoY, 9, "FD");
  doc.setTextColor(...GOLD);
  doc.setFont("times", "normal");
  doc.setFontSize(16);
  doc.text("M", logoX, logoY + 5.2, { align: "center" });

  // Brand Name & Address in Header
  doc.setTextColor(...IVORY);
  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.text("MULBERRY HOMESTAYS", margin + 22, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...GOLD);
  doc.text("BAILPOKHRA · RAMNAGAR · NAINITAL · UTTARAKHAND", margin + 22, 25);

  doc.setTextColor(195, 204, 197);
  doc.setFontSize(7.6);
  doc.text(
    `${CONTACT_INFO.location}  ·  ${getWebsiteUrl().replace(/^https?:\/\//, "")}`,
    margin + 22,
    31
  );

  // Right Header Reference Block
  doc.setTextColor(...GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("RESERVATION FOLIO", pageW - margin, 17, { align: "right" });

  doc.setTextColor(...IVORY);
  doc.setFont("times", "bold");
  doc.setFontSize(13);
  doc.text(String(booking.reference || `#${booking.id}`), pageW - margin, 24, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(195, 204, 197);
  doc.text(
    `Issued: ${new Date(booking.created_at || Date.now()).toLocaleDateString("en-IN", { dateStyle: "medium" })}`,
    pageW - margin,
    30,
    { align: "right" }
  );

  // Status Bar: Pending Confirmation
  let cursorY = 56;
  doc.setFillColor(...FOREST);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, cursorY, contentW, 13, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...GOLD);
  doc.text(`STATUS: ${String(booking.status || "Pending Confirmation").toUpperCase()}`, margin + 5, cursorY + 8.2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...IVORY);
  doc.text(
    `Ref: ${booking.reference || `#${booking.id}`} · Subject to hotel availability review`,
    pageW - margin - 5,
    cursorY + 8.2,
    { align: "right" }
  );

  cursorY += 20;

  // Section 1 Table: Guest & Stay Details via jspdf-autotable
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...FOREST);
  doc.text("GUEST & RESERVATION DETAILS", margin, cursorY);
  cursorY += 3;

  const isServicesOnly = !booking.room_type_id && !booking.room_type;
  const durationLabel = isServicesOnly
    ? "Single Day / Event Slot"
    : `${booking.nights} ${Number(booking.nights) === 1 ? "Night" : "Nights"}`;
  const totalDisplay =
    formattedTotal || `INR ${Number(booking.estimated_total || 0).toLocaleString("en-IN")}`;
  const selectedServicesText =
    booking.extras && booking.extras.length > 0
      ? booking.extras.join(", ")
      : "Standard Sanctuary Arrival";

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.8,
      cellPadding: 3.6,
      textColor: INK,
      lineColor: [215, 222, 217],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: BLACK,
      textColor: GOLD,
      fontStyle: "bold",
      fontSize: 8.2,
    },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: FOREST_SOFT, textColor: FOREST, cellWidth: 52 },
      1: { fillColor: [255, 255, 255] },
    },
    head: [["Reservation Field", "Confirmed Submission Details"]],
    body: [
      ["Reservation Reference", String(booking.reference || `#${booking.id}`)],
      ["Booking Status", String(booking.status || "Pending Confirmation")],
      ["Customer Name", String(booking.guest_name || "-")],
      ["Email Address", String(booking.email || "-")],
      ["Contact Number", String(booking.phone || "-")],
      [
        isServicesOnly ? "Booking Category" : "Room / Sanctuary Type",
        String(booking.room_type_name || (isServicesOnly ? "Homestay Services Only" : "-")),
      ],
      [
        isServicesOnly ? "Visit / Event Date" : "Check-In Date",
        isServicesOnly
          ? String(booking.check_in || "-")
          : `${booking.check_in} (From ${HOTEL_INFO.checkIn})`,
      ],
      ...(isServicesOnly
        ? []
        : [["Check-Out Date", `${booking.check_out} (Until ${HOTEL_INFO.checkOut})`]]),
      ["Duration", durationLabel],
      ["Number of Guests", `${booking.guests} ${Number(booking.guests) === 1 ? "Guest" : "Guests"}`],
      ["Selected Services", selectedServicesText],
      ["Special Requests", booking.notes ? String(booking.notes) : "None specified"],
      ["Payment Preference", String(booking.payment_mode || "Pay on Arrival")],
      [
        "Estimated Total Amount",
        `${totalDisplay} (Base: INR ${Number(booking.estimated_total || 0).toLocaleString("en-IN")})`,
      ],
    ],
  });

  const finalTableY = doc.lastAutoTable ? doc.lastAutoTable.finalY : cursorY + 120;

  // Important Notice Box below table
  const noticeY = Math.min(finalTableY + 8, pageH - 58);
  doc.setFillColor(...IVORY);
  doc.setDrawColor(...GOLD_DARK);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, noticeY, contentW, 27, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...FOREST);
  doc.text("IMPORTANT RESERVATION NOTES", margin + 4, noticeY + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text(
    [
      "• Initial booking status is Pending Confirmation until verified by Mulberry Homestays Front Desk.",
      "• All displayed room and service rates are inclusive of applicable taxes.",
      "• Complimentary date amendments accepted up to 7 days prior. Safari permits require photo ID 15 days prior.",
    ],
    margin + 4,
    noticeY + 11.5
  );

  // Dark Forest & Black Branded Footer
  const footerTop = pageH - 22;
  doc.setFillColor(...BLACK);
  doc.rect(0, footerTop, pageW, 22, "F");
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.line(0, footerTop, pageW, footerTop);

  doc.setTextColor(...GOLD);
  doc.setFont("times", "bold");
  doc.setFontSize(9.5);
  doc.text(CONTACT_INFO.businessName, margin, footerTop + 8);

  doc.setTextColor(215, 222, 217);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.text(`${CONTACT_INFO.location}   ·   Web: ${getWebsiteUrl()}`, margin, footerTop + 13.5);
  doc.text(
    `WhatsApp: +${getOwnerWhatsappNumber()}   ·   Email: ${CONTACT_INFO.email}`,
    margin,
    footerTop + 18
  );

  const safeRef = String(booking.reference || booking.id).replace(/[^a-zA-Z0-9_-]/g, "");
  const filename = `Mulberry-Reservation-${safeRef}.pdf`;
  const blob = doc.output("blob");
  const dataUri = doc.output("datauristring");
  const base64 = dataUri.split(",")[1] || "";
  const file = new File([blob], filename, { type: "application/pdf" });

  return {
    filename,
    blob,
    dataUri,
    base64,
    byteSize: blob.size,
    file,
    download: () => doc.save(filename),
  };
}
