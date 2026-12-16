import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { CONTACT_INFO, getOfficialWhatsappDigits, getWebsiteUrl } from "../config/contactConfig.js";

function formatInr(amount) {
  const num = Number(amount) || 0;
  return `INR ${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Draws subtle Kumaon mountains, pine trees, botanical leaves & deer silhouette
 * in soft sage tones on the ivory A4 sheet without obscuring foreground typography.
 */
function drawNatureArtwork(doc, pageW, pageH, SAGE_FAINT, OLIVE_SOFT, GOLD) {
  // Faint ivory sheet fill
  doc.setFillColor(251, 249, 243);
  doc.rect(0, 0, pageW, pageH, "F");

  // Subtle top botanical corner vine (right of header)
  doc.setDrawColor(...OLIVE_SOFT);
  doc.setLineWidth(0.3);

  // Subtle mountain ridge silhouette above footer
  const baseY = pageH - 28;
  doc.setFillColor(...SAGE_FAINT);
  doc.triangle(0, baseY, 42, baseY - 14, 92, baseY, "F");
  doc.triangle(55, baseY, 112, baseY - 20, 168, baseY, "F");
  doc.triangle(135, baseY, 182, baseY - 11, pageW, baseY, "F");

  // Minimalist pine silhouettes along left ridge
  const drawPine = (cx, y, h) => {
    doc.setFillColor(225, 232, 226);
    doc.triangle(cx, y - h, cx - h * 0.35, y - h * 0.35, cx + h * 0.35, y - h * 0.35, "F");
    doc.triangle(cx, y - h * 0.65, cx - h * 0.44, y, cx + h * 0.44, y, "F");
  };
  drawPine(18, baseY, 12);
  drawPine(27, baseY, 9);
  drawPine(192, baseY, 10);

  // Subtle deer silhouette on right meadow
  const dx = 176;
  const dy = baseY - 2;
  doc.setFillColor(220, 228, 221);
  doc.ellipse(dx, dy - 3.2, 2.8, 1.3, "F"); // torso
  doc.circle(dx + 3.2, dy - 5.4, 0.9, "F"); // head
  doc.setDrawColor(220, 228, 221);
  doc.setLineWidth(0.5);
  doc.line(dx + 2.1, dy - 3.6, dx + 3.0, dy - 5.2); // neck
  doc.line(dx - 1.6, dy - 2.3, dx - 2.0, dy); // back leg
  doc.line(dx + 1.5, dy - 2.3, dx + 1.9, dy); // front leg
  doc.line(dx + 3.2, dy - 6.2, dx + 2.6, dy - 7.6); // antler 1
  doc.line(dx + 3.4, dy - 6.2, dx + 4.1, dy - 7.4); // antler 2

  // Outer fine gold frame border
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.35);
  doc.rect(8, 8, pageW - 16, pageH - 16);
}

/**
 * Generates an olive-green & ivory nature-themed A4 Invoice / Billing Receipt PDF.
 */
export function generateInvoicePdf(invoice) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;

  // Olive-Green, Ivory & Antique Gold Palette
  const OLIVE = [52, 74, 59];        // #344a3b matching logo.svg
  const OLIVE_DARK = [31, 51, 39];   // #1f3327
  const OLIVE_SOFT = [238, 242, 236];
  const SAGE_FAINT = [236, 241, 237];
  const IVORY = [251, 249, 243];
  const GOLD = [182, 140, 67];       // #b68c43
  const INK = [28, 38, 32];
  const MUTED = [85, 97, 89];

  drawNatureArtwork(doc, pageW, pageH, SAGE_FAINT, OLIVE_SOFT, GOLD);

  // ==========================================
  // 1. HEADER BAND (Olive Green + Botanical Crest)
  // ==========================================
  doc.setFillColor(...OLIVE_DARK);
  doc.rect(8, 8, pageW - 16, 42, "F");
  doc.setFillColor(...GOLD);
  doc.rect(8, 50, pageW - 16, 1.1, "F");

  // Original Mulberry Logo Crest (Olive circle + Serif 'M' + leaf sprigs)
  const logoX = margin + 9;
  const logoY = 27;
  doc.setFillColor(...OLIVE);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.75);
  doc.circle(logoX, logoY, 9.5, "FD");
  doc.setTextColor(...IVORY);
  doc.setFont("times", "normal");
  doc.setFontSize(17);
  doc.text("M", logoX, logoY + 5.6, { align: "center" });

  // Subtle decorative leaf sprigs flanking crest bottom
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.35);
  doc.ellipse(logoX - 8, logoY + 8.5, 2.2, 0.8, "S");
  doc.ellipse(logoX + 8, logoY + 8.5, 2.2, 0.8, "S");

  // Business Details (Left)
  const websiteUrl = getWebsiteUrl();
  const whatsappDisplay = `+${getOfficialWhatsappDigits()}`;

  doc.setTextColor(...IVORY);
  doc.setFont("times", "bold");
  doc.setFontSize(17);
  doc.text("MULBERRY HOMESTAYS", margin + 22, 21);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...GOLD);
  doc.text(CONTACT_INFO.location.toUpperCase(), margin + 22, 26.5);

  doc.setTextColor(225, 232, 227);
  doc.setFontSize(7.6);
  doc.text(
    `Email: ${CONTACT_INFO.email}   ·   WhatsApp: ${whatsappDisplay}`,
    margin + 22,
    32
  );
  doc.text(`Website: ${websiteUrl}`, margin + 22, 37);

  if (invoice.is_gst_registered && invoice.gstin_snapshot) {
    doc.setTextColor(...GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.text(`GSTIN: ${invoice.gstin_snapshot}`, margin + 22, 42.5);
  }

  // Document Type & Invoice Metadata (Right)
  const isTaxInvoice = Boolean(
    invoice.is_gst_registered && invoice.gstin_snapshot && invoice.document_type === "TAX_INVOICE"
  );
  const docHeading = isTaxInvoice ? "TAX INVOICE" : "BILLING RECEIPT";

  doc.setTextColor(...GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(docHeading, pageW - margin, 19, { align: "right" });

  doc.setTextColor(...IVORY);
  doc.setFont("times", "bold");
  doc.setFontSize(11.5);
  doc.text(String(invoice.invoice_number || "MH-DRAFT"), pageW - margin, 25.5, { align: "right" });

  const issuedFormatted = new Date(invoice.issued_at || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(225, 232, 227);
  doc.text(`Invoice Date: ${issuedFormatted}`, pageW - margin, 31.5, { align: "right" });
  doc.text(`Booking Ref: ${invoice.booking_reference || `#${invoice.booking_id}`}`, pageW - margin, 36.5, {
    align: "right",
  });

  // ==========================================
  // 2. GUEST & STAY INFORMATION CARDS
  // ==========================================
  let y = 57;
  const colGap = 5;
  const boxW = (contentW - colGap) / 2;
  const boxH = 42;

  // Left Card: Guest Information
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...OLIVE);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, y, boxW, boxH, 1.5, 1.5, "FD");
  doc.setFillColor(...OLIVE_SOFT);
  doc.rect(margin, y, boxW, 6.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...OLIVE_DARK);
  doc.text("GUEST INFORMATION", margin + 3.5, y + 4.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text(String(invoice.guest_name || "-"), margin + 3.5, y + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text(`Phone: ${invoice.guest_phone || "-"}`, margin + 3.5, y + 17);
  doc.text(`Email: ${invoice.guest_email || "-"}`, margin + 3.5, y + 21.8);
  const adultsCount = Number(invoice.adults) || 1;
  const childrenCount = Number(invoice.children) || 0;
  doc.text(
    `Guests: ${adultsCount} Adult${adultsCount === 1 ? "" : "s"}${
      childrenCount > 0 ? `, ${childrenCount} Child${childrenCount === 1 ? "" : "ren"}` : ""
    }`,
    margin + 3.5,
    y + 26.6
  );

  const addrText = String(invoice.billing_address || "").trim();
  const wrappedAddr = doc.splitTextToSize(
    `Billing Address: ${addrText || "Bailpokhra Check-In / Not Specified"}`,
    boxW - 7
  );
  doc.text(wrappedAddr.slice(0, 2), margin + 3.5, y + 31.6);

  // Right Card: Stay Information
  const rx = margin + boxW + colGap;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...OLIVE);
  doc.roundedRect(rx, y, boxW, boxH, 1.5, 1.5, "FD");
  doc.setFillColor(...OLIVE_SOFT);
  doc.rect(rx, y, boxW, 6.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...OLIVE_DARK);
  doc.text("STAY & RESERVATION DETAILS", rx + 3.5, y + 4.5);

  const isServicesOnly = !invoice.room_type_name || invoice.room_type_name === "Homestay Services Only";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.2);
  doc.setTextColor(...INK);
  doc.text(String(invoice.room_type_name || "Homestay Services Only"), rx + 3.5, y + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text(
    `Assigned Room: ${
      isServicesOnly ? "Services Only (No Room)" : invoice.assigned_room_number || "Pending Assignment"
    }`,
    rx + 3.5,
    y + 17
  );
  doc.text(
    isServicesOnly
      ? `Visit / Event Date: ${invoice.check_in}`
      : `Check-In: ${invoice.check_in} (${CONTACT_INFO.checkInTime})`,
    rx + 3.5,
    y + 21.8
  );
  doc.text(
    isServicesOnly
      ? `Slot Duration: Single Day / Event`
      : `Check-Out: ${invoice.check_out} (${CONTACT_INFO.checkOutTime})`,
    rx + 3.5,
    y + 26.6
  );
  doc.text(
    `Total Nights: ${isServicesOnly ? "N/A" : `${invoice.nights || 1} Night(s)`}   ·   Status: ${
      invoice.booking_status || "Confirmed"
    }`,
    rx + 3.5,
    y + 31.6
  );

  // ==========================================
  // 3. ITEMIZED BILLING TABLE
  // ==========================================
  y += boxH + 7;
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  const bodyRows = items.map((item, idx) => {
    const rateIncl = Number(item.unitRateInclusive ?? item.unit_rate_inclusive ?? 0);
    const totalAmt = Number(item.totalAmount ?? item.total_amount ?? 0);
    const gstRate = Number(item.gstRate ?? item.gst_rate ?? 0);
    const treatment = item.taxTreatment ?? item.tax_treatment ?? "taxable";

    let descLabel = String(item.description || "");
    if (isTaxInvoice) {
      if (treatment === "taxable" && gstRate > 0) {
        descLabel += `\n(Incl. ${gstRate}% GST · Taxable: ${formatInr(
          item.taxableValue ?? item.taxable_value ?? totalAmt
        )})`;
      } else {
        descLabel += `\n(${treatment === "exempt" ? "GST Exempt" : "Non-Taxable"})`;
      }
    }

    return [
      String(item.serialNo ?? item.serial_no ?? idx + 1),
      descLabel,
      String(item.quantity ?? 1),
      formatInr(rateIncl),
      formatInr(totalAmt),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      cellPadding: 3.2,
      textColor: INK,
      lineColor: [212, 220, 214],
      lineWidth: 0.25,
      valign: "middle",
    },
    headStyles: {
      fillColor: OLIVE,
      textColor: IVORY,
      fontStyle: "bold",
      fontSize: 8.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 248],
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 14 },
      1: { cellWidth: "auto" },
      2: { halign: "center", cellWidth: 22 },
      3: { halign: "right", cellWidth: 32 },
      4: { halign: "right", cellWidth: 34, fontStyle: "bold" },
    },
    head: [["S.No.", "Description", "Qty / Nights", "Rate (Incl.)", "Amount"]],
    body: bodyRows.length > 0 ? bodyRows : [["1", "Homestay Services / Stay", "1", formatInr(invoice.grand_total), formatInr(invoice.grand_total)]],
  });

  let afterTableY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 7 : y + 60;
  if (afterTableY > pageH - 86) {
    doc.addPage();
    drawNatureArtwork(doc, pageW, pageH, SAGE_FAINT, OLIVE_SOFT, GOLD);
    afterTableY = 20;
  }

  // ==========================================
  // 4. PAYMENT SUMMARY & TAX BREAKDOWN
  // ==========================================
  const summaryH = isTaxInvoice ? 54 : 45;
  const leftSummaryW = contentW * 0.50;
  const rightSummaryW = contentW * 0.47;
  const rightSummaryX = margin + contentW - rightSummaryW;

  // Left Box: Payment Status & Tax Compliance Info
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...OLIVE);
  doc.roundedRect(margin, afterTableY, leftSummaryW, summaryH, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...OLIVE_DARK);
  doc.text("PAYMENT SUMMARY", margin + 4, afterTableY + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...INK);
  doc.text(`Payment Status: ${invoice.payment_status || "Unpaid"}`, margin + 4, afterTableY + 12.5);
  doc.text(`Payment Method: ${invoice.payment_method || "Pay on Arrival"}`, margin + 4, afterTableY + 17.5);
  doc.text(
    `Payment Reference: ${invoice.payment_reference ? invoice.payment_reference : "—"}`,
    margin + 4,
    afterTableY + 22.5
  );
  doc.text(
    `Advance Paid: ${formatInr(invoice.advance_payment)}   ·   Received: ${formatInr(
      invoice.amount_received
    )}`,
    margin + 4,
    afterTableY + 27.5
  );
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...OLIVE_DARK);
  doc.text(`Outstanding Balance: ${formatInr(invoice.outstanding_balance)}`, margin + 4, afterTableY + 32.8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  const taxComplianceNote = isTaxInvoice
    ? "GST is extracted from GST-inclusive rates; no tax is added above quoted totals."
    : "Billing Receipt issued without collecting GST (non-GST registration or exempt supply).";
  doc.text(doc.splitTextToSize(taxComplianceNote, leftSummaryW - 8), margin + 4, afterTableY + 38.5);

  // Right Box: Totals & Tax Extraction
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...OLIVE);
  doc.roundedRect(rightSummaryX, afterTableY, rightSummaryW, summaryH, 1.5, 1.5, "FD");

  let ry = afterTableY + 6.5;
  const labelX = rightSummaryX + 4;
  const valX = rightSummaryX + rightSummaryW - 4;

  const drawRow = (label, value, bold = false, color = INK) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(8);
    doc.setTextColor(...color);
    doc.text(label, labelX, ry);
    doc.text(value, valX, ry, { align: "right" });
    ry += 5;
  };

  const discountVal = Number(invoice.discount_amount) || 0;
  if (discountVal > 0) {
    drawRow("Gross Total (Incl.)", formatInr(invoice.gross_inclusive_total), false, MUTED);
    drawRow("Authorized Discount", `- ${formatInr(discountVal)}`, false, [155, 45, 45]);
  }

  if (isTaxInvoice) {
    drawRow("Total Taxable Value", formatInr(invoice.total_taxable_value));
    if (invoice.supply_type === "inter_state") {
      drawRow("IGST (Extracted)", formatInr(invoice.igst_amount));
    } else {
      drawRow("CGST (Extracted)", formatInr(invoice.cgst_amount));
      drawRow("SGST (Extracted)", formatInr(invoice.sgst_amount));
    }
  } else {
    drawRow("Subtotal (Tax-Inclusive)", formatInr(invoice.grand_total));
  }

  // Highlighted Grand Total bar
  doc.setFillColor(...OLIVE);
  doc.rect(rightSummaryX + 1, ry - 2.2, rightSummaryW - 2, 7.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...IVORY);
  doc.text("GRAND TOTAL", labelX, ry + 2.7);
  doc.text(formatInr(invoice.grand_total), valX, ry + 2.7, { align: "right" });
  ry += 8.5;

  drawRow("Amount Received", `- ${formatInr(invoice.amount_received)}`, false, OLIVE_DARK);
  drawRow("Balance Due", formatInr(invoice.outstanding_balance), true, OLIVE_DARK);

  // ==========================================
  // 5. AUTHORIZED SIGNATURE & BOTANICAL FOOTER
  // ==========================================
  const sigY = Math.min(afterTableY + summaryH + 15, pageH - 31);
  doc.setDrawColor(...OLIVE);
  doc.setLineWidth(0.35);
  doc.line(pageW - margin - 55, sigY, pageW - margin, sigY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...OLIVE_DARK);
  doc.text("Authorized Signatory", pageW - margin - 27.5, sigY + 4.2, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text("Mulberry Homestays · Bailpokhra", pageW - margin - 27.5, sigY + 8, { align: "center" });

  if (invoice.notes) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.3);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(`Note: ${invoice.notes}`, contentW - 65), margin, sigY + 1);
  }

  // Footer band
  const footerTop = pageH - 22;
  doc.setFillColor(...OLIVE_DARK);
  doc.rect(8, footerTop, pageW - 16, 14, "F");
  doc.setTextColor(...IVORY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.3);
  doc.text(
    `${CONTACT_INFO.businessName} · ${CONTACT_INFO.location} · Web: ${websiteUrl}`,
    pageW / 2,
    footerTop + 5.5,
    { align: "center" }
  );
  doc.setTextColor(...GOLD);
  doc.text(
    `Email: ${CONTACT_INFO.email}   ·   WhatsApp: ${whatsappDisplay}   ·   Thank you for staying with us`,
    pageW / 2,
    footerTop + 10.5,
    { align: "center" }
  );

  const safeNum = String(invoice.invoice_number || invoice.id || "Receipt").replace(/[^a-zA-Z0-9_-]/g, "");
  const filename = `Mulberry-Invoice-${safeNum}.pdf`;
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
