/**
 * Authoritative client-side mirror of Mulberry Homestays GST-inclusive billing math.
 * Used for live staff previews and local fallback; database RPC `generate_booking_invoice`
 * performs identical authoritative calculations when connected to Supabase.
 */

export function round2(value) {
  const num = Number(value) || 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function splitGstPaise(totalGst, supplyType = "intra_state") {
  const totalPaise = Math.max(0, Math.round(round2(totalGst) * 100));
  if (supplyType === "inter_state") {
    return {
      cgst: 0,
      sgst: 0,
      igst: totalPaise / 100,
    };
  }
  const cgstPaise = Math.floor(totalPaise / 2);
  const sgstPaise = totalPaise - cgstPaise;
  return {
    cgst: cgstPaise / 100,
    sgst: sgstPaise / 100,
    igst: 0,
  };
}

export function calculateItemGstBreakdown({
  quantity = 1,
  unitRateInclusive = 0,
  lineDiscount = 0,
  gstRate = 0,
  taxTreatment = "taxable",
  applyGst = false,
  supplyType = "intra_state",
}) {
  const qty = Math.max(0, Number(quantity) || 0);
  const rate = round2(Math.max(0, Number(unitRateInclusive) || 0));
  const grossInclusive = round2(qty * rate);
  const discount = round2(Math.min(grossInclusive, Math.max(0, Number(lineDiscount) || 0)));
  const netInclusive = round2(grossInclusive - discount);
  const ratePct = Math.max(0, Number(gstRate) || 0);

  if (!applyGst || taxTreatment !== "taxable" || ratePct <= 0 || netInclusive <= 0) {
    return {
      grossInclusive,
      discount,
      netInclusive,
      taxableValue: netInclusive,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalTax: 0,
      gstRate: applyGst && taxTreatment === "taxable" ? ratePct : 0,
    };
  }

  const taxableValue = round2(netInclusive / (1 + ratePct / 100));
  const totalTax = round2(netInclusive - taxableValue);
  const { cgst, sgst, igst } = splitGstPaise(totalTax, supplyType);

  return {
    grossInclusive,
    discount,
    netInclusive,
    taxableValue,
    cgst,
    sgst,
    igst,
    totalTax,
    gstRate: ratePct,
  };
}

export function derivePaymentStatus({ grandTotal, amountReceived, refundedAmount = 0 }) {
  const total = round2(grandTotal);
  const received = round2(amountReceived);
  const refunded = round2(refundedAmount);

  if (refunded > 0 && received <= 0) return "Refunded";
  if (total > 0 && received >= total) return "Paid";
  if (received > 0) return "Partially Paid";
  return "Unpaid";
}

export function calculateInvoiceSummary({
  items = [],
  invoiceDiscount = 0,
  isGstRegistered = false,
  gstin = "",
  supplyType = "intra_state",
  payments = [],
}) {
  const cleanGstin = String(gstin || "").trim().toUpperCase();
  const applyGst = Boolean(isGstRegistered && cleanGstin.length > 0);
  const documentType = applyGst ? "TAX_INVOICE" : "BILLING_RECEIPT";

  // 1. Compute base post-line-discount amounts first
  const staged = items.map((item, idx) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = round2(Math.max(0, Number(item.unitRateInclusive ?? item.rate) || 0));
    const gross = round2(qty * rate);
    const itemDisc = round2(Math.min(gross, Math.max(0, Number(item.discountAmount) || 0)));
    const afterItemDisc = round2(gross - itemDisc);
    return {
      serialNo: idx + 1,
      itemType: item.itemType || "service",
      description: String(item.description || "").trim() || `Item ${idx + 1}`,
      quantity: qty,
      unitRateInclusive: rate,
      grossInclusive: gross,
      lineDiscount: itemDisc,
      afterItemDisc,
      gstRate: Math.max(0, Number(item.gstRate ?? item.gst_rate) || 0),
      taxTreatment: item.taxTreatment || item.tax_treatment || "taxable",
    };
  });

  const grossTotal = round2(staged.reduce((sum, i) => sum + i.grossInclusive, 0));
  const itemDiscountSum = round2(staged.reduce((sum, i) => sum + i.lineDiscount, 0));
  const subtotalBeforeGlobalDiscount = round2(
    staged.reduce((sum, i) => sum + i.afterItemDisc, 0)
  );
  const globalDisc = round2(
    Math.min(subtotalBeforeGlobalDiscount, Math.max(0, Number(invoiceDiscount) || 0))
  );

  // 2. Proportionally allocate invoice-level discount before extracting GST
  let allocatedPaise = 0;
  const targetDiscPaise = Math.round(globalDisc * 100);
  const totalBasePaise = Math.round(subtotalBeforeGlobalDiscount * 100);

  const computedItems = staged.map((item, idx) => {
    let extraDisc = 0;
    if (targetDiscPaise > 0 && totalBasePaise > 0) {
      if (idx === staged.length - 1) {
        extraDisc = Math.max(0, (targetDiscPaise - allocatedPaise) / 100);
      } else {
        const sharePaise = Math.floor(
          (Math.round(item.afterItemDisc * 100) * targetDiscPaise) / totalBasePaise
        );
        allocatedPaise += sharePaise;
        extraDisc = sharePaise / 100;
      }
    }

    const combinedDiscount = round2(item.lineDiscount + extraDisc);
    const breakdown = calculateItemGstBreakdown({
      quantity: item.quantity,
      unitRateInclusive: item.unitRateInclusive,
      lineDiscount: combinedDiscount,
      gstRate: item.gstRate,
      taxTreatment: item.taxTreatment,
      applyGst,
      supplyType,
    });

    return {
      serialNo: item.serialNo,
      itemType: item.itemType,
      description: item.description,
      quantity: item.quantity,
      unitRateInclusive: item.unitRateInclusive,
      discountAmount: breakdown.discount,
      gstRate: breakdown.gstRate,
      taxTreatment: item.taxTreatment,
      taxableValue: breakdown.taxableValue,
      cgstAmount: breakdown.cgst,
      sgstAmount: breakdown.sgst,
      igstAmount: breakdown.igst,
      totalTaxAmount: breakdown.totalTax,
      totalAmount: breakdown.netInclusive,
    };
  });

  const totalDiscount = round2(itemDiscountSum + globalDisc);
  const totalTaxableValue = round2(
    computedItems.reduce((sum, i) => sum + i.taxableValue, 0)
  );
  const cgstAmount = round2(computedItems.reduce((sum, i) => sum + i.cgstAmount, 0));
  const sgstAmount = round2(computedItems.reduce((sum, i) => sum + i.sgstAmount, 0));
  const igstAmount = round2(computedItems.reduce((sum, i) => sum + i.igstAmount, 0));
  const totalTaxAmount = round2(cgstAmount + sgstAmount + igstAmount);
  const grandTotal = round2(computedItems.reduce((sum, i) => sum + i.totalAmount, 0));

  const paidPayments = (Array.isArray(payments) ? payments : []).filter(
    (p) => p.status === "Paid"
  );
  const refundedPayments = (Array.isArray(payments) ? payments : []).filter(
    (p) => p.status === "Refunded"
  );

  const advancePayment = round2(
    paidPayments
      .filter((p) => String(p.notes || p.payment_type || "").toLowerCase().includes("advance"))
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  );
  const amountReceived = round2(
    paidPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  );
  const refundedAmount = round2(
    refundedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  );
  const outstandingBalance = round2(Math.max(0, grandTotal - amountReceived));
  const latestPayment = paidPayments[0] || payments[0] || null;
  const paymentStatus = derivePaymentStatus({
    grandTotal,
    amountReceived,
    refundedAmount,
  });

  return {
    documentType,
    isGstRegistered: applyGst,
    gstinSnapshot: applyGst ? cleanGstin : "",
    supplyType,
    grossInclusiveTotal: grossTotal,
    discountAmount: totalDiscount,
    totalTaxableValue,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTaxAmount,
    grandTotal,
    advancePayment,
    amountReceived,
    outstandingBalance,
    paymentMethod: latestPayment?.payment_method || "Pay on Arrival",
    paymentReference: latestPayment?.transaction_reference || "",
    paymentStatus,
    items: computedItems,
  };
}

export function summarizeChargesByCategory(items = []) {
  let roomCharges = 0;
  let foodCharges = 0;
  let poolCharges = 0;
  let additionalServiceCharges = 0;

  for (const item of Array.isArray(items) ? items : []) {
    const type = String(item.itemType ?? item.item_type ?? "").toLowerCase();
    const desc = String(item.description || "").toLowerCase();
    const amount = round2(
      Number(item.totalAmount ?? item.total_amount) ||
        (Number(item.quantity) || 1) *
          (Number(item.unitRateInclusive ?? item.unit_rate_inclusive ?? item.rate) || 0)
    );

    if (type === "accommodation") {
      roomCharges += amount;
    } else if (type === "meal" || /\b(meal|breakfast|lunch|dinner|food|tea|snacks|thali)\b/.test(desc)) {
      foodCharges += amount;
    } else if (desc.includes("pool") || desc.includes("swim")) {
      poolCharges += amount;
    } else {
      additionalServiceCharges += amount;
    }
  }

  return {
    roomCharges: round2(roomCharges),
    foodCharges: round2(foodCharges),
    poolCharges: round2(poolCharges),
    additionalServiceCharges: round2(additionalServiceCharges),
  };
}

export function validatePaymentCollection({
  amount,
  outstandingBalance,
  paymentMethod,
  paymentType,
}) {
  const num = round2(amount);
  const outstanding = round2(outstandingBalance);

  if (!num || num <= 0) {
    return "Enter a valid positive payment amount greater than ₹0.";
  }
  if (outstanding <= 0) {
    return "This reservation is already fully paid. No balance remains due.";
  }
  if (num > outstanding) {
    return `Overpayment blocked: ₹${num.toLocaleString("en-IN")} exceeds the outstanding balance of ₹${outstanding.toLocaleString("en-IN")}.`;
  }
  if (!["Cash", "UPI", "Card", "Bank Transfer", "Online"].includes(paymentMethod)) {
    return "Select a valid payment method (Cash, UPI, Card, or Bank Transfer).";
  }
  if (!["Advance", "Partial", "Final"].includes(paymentType)) {
    return "Select a valid payment type (Advance, Partial, or Final).";
  }
  return null;
}
