import type { VatTaxInput } from "../types.js";

interface JurisdictionRule {
  name: string;
  taxName: string;
  standardBps: number; // basis points (2000 = 20.00%)
  reducedBps: number;
  currency: string;
  isEu: boolean;
}

const JURISDICTIONS: Record<string, JurisdictionRule> = {
  // EU-27
  AT: { name: "Austria", taxName: "VAT (USt)", standardBps: 2000, reducedBps: 1000, currency: "EUR", isEu: true },
  BE: { name: "Belgium", taxName: "VAT (BTW/TVA)", standardBps: 2100, reducedBps: 600, currency: "EUR", isEu: true },
  BG: { name: "Bulgaria", taxName: "VAT (DDS)", standardBps: 2000, reducedBps: 900, currency: "BGN", isEu: true },
  HR: { name: "Croatia", taxName: "VAT (PDV)", standardBps: 2500, reducedBps: 1300, currency: "EUR", isEu: true },
  CY: { name: "Cyprus", taxName: "VAT", standardBps: 1900, reducedBps: 900, currency: "EUR", isEu: true },
  CZ: { name: "Czechia", taxName: "VAT (DPH)", standardBps: 2100, reducedBps: 1200, currency: "CZK", isEu: true },
  DK: { name: "Denmark", taxName: "VAT (Moms)", standardBps: 2500, reducedBps: 2500, currency: "DKK", isEu: true },
  EE: { name: "Estonia", taxName: "VAT (KM)", standardBps: 2200, reducedBps: 900, currency: "EUR", isEu: true },
  FI: { name: "Finland", taxName: "VAT (ALV)", standardBps: 2550, reducedBps: 1400, currency: "EUR", isEu: true },
  FR: { name: "France", taxName: "VAT (TVA)", standardBps: 2000, reducedBps: 550, currency: "EUR", isEu: true },
  DE: { name: "Germany", taxName: "VAT (MwSt)", standardBps: 1900, reducedBps: 700, currency: "EUR", isEu: true },
  GR: { name: "Greece", taxName: "VAT (FPA)", standardBps: 2400, reducedBps: 1300, currency: "EUR", isEu: true },
  HU: { name: "Hungary", taxName: "VAT (AFA)", standardBps: 2700, reducedBps: 500, currency: "HUF", isEu: true },
  IE: { name: "Ireland", taxName: "VAT", standardBps: 2300, reducedBps: 1350, currency: "EUR", isEu: true },
  IT: { name: "Italy", taxName: "VAT (IVA)", standardBps: 2200, reducedBps: 1000, currency: "EUR", isEu: true },
  LV: { name: "Latvia", taxName: "VAT (PVN)", standardBps: 2100, reducedBps: 1200, currency: "EUR", isEu: true },
  LT: { name: "Lithuania", taxName: "VAT (PVM)", standardBps: 2100, reducedBps: 900, currency: "EUR", isEu: true },
  LU: { name: "Luxembourg", taxName: "VAT (TVA)", standardBps: 1700, reducedBps: 800, currency: "EUR", isEu: true },
  MT: { name: "Malta", taxName: "VAT", standardBps: 1800, reducedBps: 700, currency: "EUR", isEu: true },
  NL: { name: "Netherlands", taxName: "VAT (BTW)", standardBps: 2100, reducedBps: 900, currency: "EUR", isEu: true },
  PL: { name: "Poland", taxName: "VAT (PTU)", standardBps: 2300, reducedBps: 800, currency: "PLN", isEu: true },
  PT: { name: "Portugal", taxName: "VAT (IVA)", standardBps: 2300, reducedBps: 600, currency: "EUR", isEu: true },
  RO: { name: "Romania", taxName: "VAT (TVA)", standardBps: 1900, reducedBps: 900, currency: "RON", isEu: true },
  SK: { name: "Slovakia", taxName: "VAT (DPH)", standardBps: 2300, reducedBps: 1900, currency: "EUR", isEu: true },
  SI: { name: "Slovenia", taxName: "VAT (DDV)", standardBps: 2200, reducedBps: 950, currency: "EUR", isEu: true },
  ES: { name: "Spain", taxName: "VAT (IVA)", standardBps: 2100, reducedBps: 1000, currency: "EUR", isEu: true },
  SE: { name: "Sweden", taxName: "VAT (Moms)", standardBps: 2500, reducedBps: 1200, currency: "SEK", isEu: true },
  // Major non-EU VAT/GST jurisdictions
  GB: { name: "United Kingdom", taxName: "VAT", standardBps: 2000, reducedBps: 500, currency: "GBP", isEu: false },
  CH: { name: "Switzerland", taxName: "VAT (MWST)", standardBps: 810, reducedBps: 260, currency: "CHF", isEu: false },
  NO: { name: "Norway", taxName: "VAT (MVA)", standardBps: 2500, reducedBps: 1500, currency: "NOK", isEu: false },
  AU: { name: "Australia", taxName: "GST", standardBps: 1000, reducedBps: 0, currency: "AUD", isEu: false },
  NZ: { name: "New Zealand", taxName: "GST", standardBps: 1500, reducedBps: 1500, currency: "NZD", isEu: false },
  JP: { name: "Japan", taxName: "JCT", standardBps: 1000, reducedBps: 800, currency: "JPY", isEu: false },
  SG: { name: "Singapore", taxName: "GST", standardBps: 900, reducedBps: 900, currency: "SGD", isEu: false },
  CA: { name: "Canada", taxName: "GST (Federal)", standardBps: 500, reducedBps: 0, currency: "CAD", isEu: false },
  AE: { name: "United Arab Emirates", taxName: "VAT", standardBps: 500, reducedBps: 0, currency: "AED", isEu: false },
  IN: { name: "India", taxName: "GST (Standard)", standardBps: 1800, reducedBps: 500, currency: "INR", isEu: false },
  // US states (base state sales tax, excluding local district surtaxes)
  "US-CA": { name: "California (US)", taxName: "Sales Tax (State Base)", standardBps: 725, reducedBps: 725, currency: "USD", isEu: false },
  "US-NY": { name: "New York (US)", taxName: "Sales Tax (State Base)", standardBps: 400, reducedBps: 400, currency: "USD", isEu: false },
  "US-TX": { name: "Texas (US)", taxName: "Sales Tax (State Base)", standardBps: 625, reducedBps: 625, currency: "USD", isEu: false },
  "US-FL": { name: "Florida (US)", taxName: "Sales Tax (State Base)", standardBps: 600, reducedBps: 600, currency: "USD", isEu: false },
  "US-WA": { name: "Washington (US)", taxName: "Sales Tax (State Base)", standardBps: 650, reducedBps: 650, currency: "USD", isEu: false },
  "US-DE": { name: "Delaware (US)", taxName: "Sales Tax", standardBps: 0, reducedBps: 0, currency: "USD", isEu: false },
  "US-OR": { name: "Oregon (US)", taxName: "Sales Tax", standardBps: 0, reducedBps: 0, currency: "USD", isEu: false },
};

function toCents(amount: number): number {
  if (!Number.isFinite(amount)) throw new Error("Amount must be a finite number");
  return Math.round(amount * 100);
}

function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

function computeLineCents(
  amountCents: number,
  rateBps: number,
  mode: "exclusive" | "inclusive"
): { netCents: number; taxCents: number; grossCents: number } {
  if (rateBps === 0) {
    return { netCents: amountCents, taxCents: 0, grossCents: amountCents };
  }
  if (mode === "exclusive") {
    const taxCents = Math.round((amountCents * rateBps) / 10000);
    return { netCents: amountCents, taxCents, grossCents: amountCents + taxCents };
  }
  // inclusive: gross = net * (1 + rateBps/10000)
  const netCents = Math.round((amountCents * 10000) / (10000 + rateBps));
  const taxCents = amountCents - netCents;
  return { netCents, taxCents, grossCents: amountCents };
}

function looksLikeEuVatId(raw?: string): boolean {
  if (!raw) return false;
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^(AT|BE|BG|HR|CY|CZ|DK|EE|FI|FR|DE|EL|GR|HU|IE|IT|LV|LT|LU|MT|NL|PL|PT|RO|SK|SI|ES|SE)[A-Z0-9]{7,13}$/.test(
    clean
  );
}

export interface VatLineResult {
  label: string;
  ratePct: number;
  net: number;
  tax: number;
  gross: number;
}

export interface VatTaxResult {
  country: string;
  jurisdictionName: string;
  taxName: string;
  currency: string;
  mode: "exclusive" | "inclusive";
  ratePct: number;
  reverseCharge: boolean;
  reverseChargeNote: string | null;
  net: number;
  tax: number;
  gross: number;
  netCents: number;
  taxCents: number;
  grossCents: number;
  items: VatLineResult[];
}

export function calculateVatTax(input: VatTaxInput): VatTaxResult {
  const code = String(input.country || "").toUpperCase().trim();
  const rule = JURISDICTIONS[code];
  if (!rule) {
    throw new Error(
      `Unsupported jurisdiction '${code}'. Supported codes include EU-27 (DE, FR, NL, ES, ...), GB, CH, NO, AU, NZ, JP, SG, CA, AE, IN, US-CA, US-NY, US-TX, US-FL, US-WA, US-DE, US-OR.`
    );
  }

  const mode: "exclusive" | "inclusive" = input.mode === "inclusive" ? "inclusive" : "exclusive";
  const sellerCode = input.sellerCountry ? input.sellerCountry.toUpperCase().trim() : "";
  const sellerRule = sellerCode ? JURISDICTIONS[sellerCode] : undefined;

  const reverseCharge = Boolean(
    rule.isEu &&
      sellerRule?.isEu &&
      sellerCode !== code &&
      looksLikeEuVatId(input.buyerVatId) &&
      looksLikeEuVatId(input.sellerVatId)
  );
  const reverseChargeNote = reverseCharge
    ? "Intra-EU B2B reverse charge applies (0% VAT charged by supplier; customer accounts for VAT in destination state)."
    : null;

  const rawItems =
    Array.isArray(input.items) && input.items.length > 0
      ? input.items
      : typeof input.amount === "number"
      ? [{ label: "Total", amount: input.amount, rateType: input.rateType }]
      : [];

  if (rawItems.length === 0) {
    throw new Error("Provide numeric 'amount' or a non-empty 'items' array.");
  }

  let totalNetCents = 0;
  let totalTaxCents = 0;
  let totalGrossCents = 0;
  const lineResults: VatLineResult[] = [];

  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i];
    const rt = it.rateType === "reduced" ? "reduced" : input.rateType === "reduced" ? "reduced" : "standard";
    const lineBps = reverseCharge ? 0 : rt === "reduced" ? rule.reducedBps : rule.standardBps;
    const calc = computeLineCents(toCents(Number(it.amount)), lineBps, mode);
    totalNetCents += calc.netCents;
    totalTaxCents += calc.taxCents;
    totalGrossCents += calc.grossCents;
    lineResults.push({
      label: it.label ? String(it.label) : `Item ${i + 1}`,
      ratePct: lineBps / 100,
      net: fromCents(calc.netCents),
      tax: fromCents(calc.taxCents),
      gross: fromCents(calc.grossCents),
    });
  }

  const effectiveBps = reverseCharge
    ? 0
    : input.rateType === "reduced"
    ? rule.reducedBps
    : rule.standardBps;

  return {
    country: code,
    jurisdictionName: rule.name,
    taxName: rule.taxName,
    currency: rule.currency,
    mode,
    ratePct: effectiveBps / 100,
    reverseCharge,
    reverseChargeNote,
    net: fromCents(totalNetCents),
    tax: fromCents(totalTaxCents),
    gross: fromCents(totalGrossCents),
    netCents: totalNetCents,
    taxCents: totalTaxCents,
    grossCents: totalGrossCents,
    items: lineResults,
  };
}

export const SUPPORTED_JURISDICTIONS_COUNT = Object.keys(JURISDICTIONS).length;
