// finmath/src/engines/vat-tax.ts
var JURISDICTIONS = {
  // EU-27
  AT: { name: "Austria", taxName: "VAT (USt)", standardBps: 2e3, reducedBps: 1e3, currency: "EUR", isEu: true },
  BE: { name: "Belgium", taxName: "VAT (BTW/TVA)", standardBps: 2100, reducedBps: 600, currency: "EUR", isEu: true },
  BG: { name: "Bulgaria", taxName: "VAT (DDS)", standardBps: 2e3, reducedBps: 900, currency: "BGN", isEu: true },
  HR: { name: "Croatia", taxName: "VAT (PDV)", standardBps: 2500, reducedBps: 1300, currency: "EUR", isEu: true },
  CY: { name: "Cyprus", taxName: "VAT", standardBps: 1900, reducedBps: 900, currency: "EUR", isEu: true },
  CZ: { name: "Czechia", taxName: "VAT (DPH)", standardBps: 2100, reducedBps: 1200, currency: "CZK", isEu: true },
  DK: { name: "Denmark", taxName: "VAT (Moms)", standardBps: 2500, reducedBps: 2500, currency: "DKK", isEu: true },
  EE: { name: "Estonia", taxName: "VAT (KM)", standardBps: 2200, reducedBps: 900, currency: "EUR", isEu: true },
  FI: { name: "Finland", taxName: "VAT (ALV)", standardBps: 2550, reducedBps: 1400, currency: "EUR", isEu: true },
  FR: { name: "France", taxName: "VAT (TVA)", standardBps: 2e3, reducedBps: 550, currency: "EUR", isEu: true },
  DE: { name: "Germany", taxName: "VAT (MwSt)", standardBps: 1900, reducedBps: 700, currency: "EUR", isEu: true },
  GR: { name: "Greece", taxName: "VAT (FPA)", standardBps: 2400, reducedBps: 1300, currency: "EUR", isEu: true },
  HU: { name: "Hungary", taxName: "VAT (AFA)", standardBps: 2700, reducedBps: 500, currency: "HUF", isEu: true },
  IE: { name: "Ireland", taxName: "VAT", standardBps: 2300, reducedBps: 1350, currency: "EUR", isEu: true },
  IT: { name: "Italy", taxName: "VAT (IVA)", standardBps: 2200, reducedBps: 1e3, currency: "EUR", isEu: true },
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
  ES: { name: "Spain", taxName: "VAT (IVA)", standardBps: 2100, reducedBps: 1e3, currency: "EUR", isEu: true },
  SE: { name: "Sweden", taxName: "VAT (Moms)", standardBps: 2500, reducedBps: 1200, currency: "SEK", isEu: true },
  // Major non-EU VAT/GST jurisdictions
  GB: { name: "United Kingdom", taxName: "VAT", standardBps: 2e3, reducedBps: 500, currency: "GBP", isEu: false },
  CH: { name: "Switzerland", taxName: "VAT (MWST)", standardBps: 810, reducedBps: 260, currency: "CHF", isEu: false },
  NO: { name: "Norway", taxName: "VAT (MVA)", standardBps: 2500, reducedBps: 1500, currency: "NOK", isEu: false },
  AU: { name: "Australia", taxName: "GST", standardBps: 1e3, reducedBps: 0, currency: "AUD", isEu: false },
  NZ: { name: "New Zealand", taxName: "GST", standardBps: 1500, reducedBps: 1500, currency: "NZD", isEu: false },
  JP: { name: "Japan", taxName: "JCT", standardBps: 1e3, reducedBps: 800, currency: "JPY", isEu: false },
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
  "US-OR": { name: "Oregon (US)", taxName: "Sales Tax", standardBps: 0, reducedBps: 0, currency: "USD", isEu: false }
};
function toCents(amount) {
  if (!Number.isFinite(amount)) throw new Error("Amount must be a finite number");
  return Math.round(amount * 100);
}
function fromCents(cents) {
  return Number((cents / 100).toFixed(2));
}
function computeLineCents(amountCents, rateBps, mode) {
  if (rateBps === 0) {
    return { netCents: amountCents, taxCents: 0, grossCents: amountCents };
  }
  if (mode === "exclusive") {
    const taxCents2 = Math.round(amountCents * rateBps / 1e4);
    return { netCents: amountCents, taxCents: taxCents2, grossCents: amountCents + taxCents2 };
  }
  const netCents = Math.round(amountCents * 1e4 / (1e4 + rateBps));
  const taxCents = amountCents - netCents;
  return { netCents, taxCents, grossCents: amountCents };
}
function looksLikeEuVatId(raw) {
  if (!raw) return false;
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^(AT|BE|BG|HR|CY|CZ|DK|EE|FI|FR|DE|EL|GR|HU|IE|IT|LV|LT|LU|MT|NL|PL|PT|RO|SK|SI|ES|SE)[A-Z0-9]{7,13}$/.test(
    clean
  );
}
function calculateVatTax(input) {
  const code = String(input.country || "").toUpperCase().trim();
  const rule = JURISDICTIONS[code];
  if (!rule) {
    throw new Error(
      `Unsupported jurisdiction '${code}'. Supported codes include EU-27 (DE, FR, NL, ES, ...), GB, CH, NO, AU, NZ, JP, SG, CA, AE, IN, US-CA, US-NY, US-TX, US-FL, US-WA, US-DE, US-OR.`
    );
  }
  const mode = input.mode === "inclusive" ? "inclusive" : "exclusive";
  const sellerCode = input.sellerCountry ? input.sellerCountry.toUpperCase().trim() : "";
  const sellerRule = sellerCode ? JURISDICTIONS[sellerCode] : void 0;
  const reverseCharge = Boolean(
    rule.isEu && sellerRule?.isEu && sellerCode !== code && looksLikeEuVatId(input.buyerVatId) && looksLikeEuVatId(input.sellerVatId)
  );
  const reverseChargeNote = reverseCharge ? "Intra-EU B2B reverse charge applies (0% VAT charged by supplier; customer accounts for VAT in destination state)." : null;
  const rawItems = Array.isArray(input.items) && input.items.length > 0 ? input.items : typeof input.amount === "number" ? [{ label: "Total", amount: input.amount, rateType: input.rateType }] : [];
  if (rawItems.length === 0) {
    throw new Error("Provide numeric 'amount' or a non-empty 'items' array.");
  }
  let totalNetCents = 0;
  let totalTaxCents = 0;
  let totalGrossCents = 0;
  const lineResults = [];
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
      gross: fromCents(calc.grossCents)
    });
  }
  const effectiveBps = reverseCharge ? 0 : input.rateType === "reduced" ? rule.reducedBps : rule.standardBps;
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
    items: lineResults
  };
}
var SUPPORTED_JURISDICTIONS_COUNT = Object.keys(JURISDICTIONS).length;

// finmath/src/engines/id-validator.ts
var IBAN_LENGTHS = {
  AL: 28,
  AD: 24,
  AT: 20,
  AZ: 28,
  BH: 22,
  BY: 28,
  BE: 16,
  BA: 20,
  BR: 29,
  BG: 22,
  CR: 22,
  HR: 21,
  CY: 28,
  CZ: 24,
  DK: 18,
  DO: 28,
  EG: 29,
  SV: 28,
  EE: 20,
  FO: 18,
  FI: 18,
  FR: 27,
  GE: 22,
  DE: 22,
  GI: 23,
  GR: 27,
  GL: 18,
  GT: 28,
  HU: 28,
  IS: 26,
  IQ: 23,
  IE: 22,
  IL: 23,
  IT: 27,
  JO: 30,
  KZ: 20,
  XK: 20,
  KW: 30,
  LV: 21,
  LB: 28,
  LY: 25,
  LI: 21,
  LT: 20,
  LU: 20,
  MK: 19,
  MT: 31,
  MR: 27,
  MU: 30,
  MC: 27,
  MD: 24,
  ME: 22,
  NL: 18,
  NO: 15,
  PK: 24,
  PS: 29,
  PL: 28,
  PT: 25,
  QA: 29,
  RO: 24,
  LC: 32,
  SM: 27,
  ST: 25,
  SA: 24,
  RS: 22,
  SC: 31,
  SK: 24,
  SI: 19,
  ES: 24,
  SE: 24,
  CH: 21,
  TN: 24,
  TR: 26,
  UA: 29,
  AE: 23,
  GB: 22,
  VA: 22,
  VG: 24
};
var EU_UK_VAT_REGEX = {
  AT: /^ATU\d{8}$/,
  BE: /^BE[01]\d{9}$/,
  BG: /^BG\d{9,10}$/,
  HR: /^HR\d{11}$/,
  CY: /^CY\d{8}[A-Z]$/,
  CZ: /^CZ\d{8,10}$/,
  DK: /^DK\d{8}$/,
  EE: /^EE\d{9}$/,
  FI: /^FI\d{8}$/,
  FR: /^FR[A-HJ-NP-Z0-9]{2}\d{9}$/,
  DE: /^DE\d{9}$/,
  GR: /^(GR|EL)\d{9}$/,
  EL: /^(GR|EL)\d{9}$/,
  HU: /^HU\d{8}$/,
  IE: /^IE(\d{7}[A-W][A-I]?|\d[A-Z+*]\d{5}[A-W])$/,
  IT: /^IT\d{11}$/,
  LV: /^LV\d{11}$/,
  LT: /^LT(\d{9}|\d{12})$/,
  LU: /^LU\d{8}$/,
  MT: /^MT\d{8}$/,
  NL: /^NL\d{9}B\d{2}$/,
  PL: /^PL\d{10}$/,
  PT: /^PT\d{9}$/,
  RO: /^RO\d{2,10}$/,
  SK: /^SK\d{10}$/,
  SI: /^SI\d{8}$/,
  ES: /^ES[A-Z0-9]\d{7}[A-Z0-9]$/,
  SE: /^SE\d{12}$/,
  GB: /^GB(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/,
  CH: /^CHE\d{9}(MWST|TVA|IVA)$/
};
function mod97(input) {
  let digits = "";
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const code = ch.charCodeAt(0);
    if (code >= 48 && code <= 57) {
      digits += ch;
    } else if (code >= 65 && code <= 90) {
      digits += String(code - 55);
    } else {
      return -1;
    }
  }
  return Number(BigInt(digits) % 97n);
}
function validateIban(clean) {
  const errors = [];
  const country = clean.slice(0, 2);
  const expectedLen = IBAN_LENGTHS[country];
  if (!expectedLen) {
    errors.push(`Unknown IBAN country code '${country}'`);
  } else if (clean.length !== expectedLen) {
    errors.push(`Invalid length for ${country} IBAN: expected ${expectedLen}, got ${clean.length}`);
  }
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(clean)) {
    errors.push("IBAN must start with 2 letters + 2 check digits followed by alphanumeric BBAN");
  }
  let checksumOk = false;
  if (errors.length === 0) {
    const rearranged = clean.slice(4) + clean.slice(0, 4);
    checksumOk = mod97(rearranged) === 1;
    if (!checksumOk) errors.push("ISO 13616 MOD-97-10 checksum failed");
  }
  const formatted = clean.replace(/(.{4})(?=.)/g, "$1 ").trim();
  return {
    type: "iban",
    valid: errors.length === 0 && checksumOk,
    normalized: clean,
    formatted,
    country,
    details: {
      length: clean.length,
      expectedLength: expectedLen ?? 0,
      checkDigits: clean.slice(2, 4),
      bban: clean.slice(4),
      mod97Valid: checksumOk
    },
    errors
  };
}
function validateBic(clean) {
  const errors = [];
  const re = /^([A-Z]{4})([A-Z]{2})([A-Z0-9]{2})([A-Z0-9]{3})?$/;
  const m = clean.match(re);
  if (!m) {
    errors.push("SWIFT/BIC must be 8 or 11 characters: 4 bank + 2 country + 2 location + optional 3 branch");
    return {
      type: "bic",
      valid: false,
      normalized: clean,
      details: { length: clean.length },
      errors
    };
  }
  const [, bankCode, country, locationCode, branchCode] = m;
  return {
    type: "bic",
    valid: true,
    normalized: clean,
    country,
    details: {
      bankCode,
      countryCode: country,
      locationCode,
      branchCode: branchCode || "XXX",
      isHeadOffice: !branchCode || branchCode === "XXX",
      isTestBic: locationCode.endsWith("0")
    },
    errors: []
  };
}
function validateLei(clean) {
  const errors = [];
  if (!/^[A-Z0-9]{18}\d{2}$/.test(clean)) {
    errors.push("ISO 17442 LEI must be 20 alphanumeric characters ending in 2 check digits");
    return {
      type: "lei",
      valid: false,
      normalized: clean,
      details: { length: clean.length },
      errors
    };
  }
  const checksumOk = mod97(clean) === 1;
  if (!checksumOk) errors.push("ISO 17442 MOD-97-10 checksum failed");
  return {
    type: "lei",
    valid: checksumOk,
    normalized: clean,
    details: {
      louPrefix: clean.slice(0, 4),
      reserved: clean.slice(4, 6),
      entityId: clean.slice(6, 18),
      checkDigits: clean.slice(18, 20),
      mod97Valid: checksumOk
    },
    errors
  };
}
function validateVatId(clean) {
  const country = clean.slice(0, 2);
  const effectiveCode = clean.startsWith("CHE") ? "CH" : country;
  const regex = EU_UK_VAT_REGEX[effectiveCode];
  if (!regex) {
    return {
      type: "vat",
      valid: false,
      normalized: clean,
      country: effectiveCode,
      details: { formatSupported: false },
      errors: [`No VAT ID pattern registered for prefix '${effectiveCode}'`]
    };
  }
  const ok = regex.test(clean);
  return {
    type: "vat",
    valid: ok,
    normalized: clean,
    country: effectiveCode,
    details: { formatSupported: true, patternMatched: ok },
    errors: ok ? [] : [`Value does not match ${effectiveCode} VAT ID format`]
  };
}
function validateFinancialId(input) {
  if (typeof input.value !== "string" || !input.value.trim()) {
    throw new Error("Field 'value' must be a non-empty string");
  }
  const clean = input.value.toUpperCase().replace(/[\s\-_.]+/g, "");
  let t = (input.type || "auto").toLowerCase();
  if (t === "auto") {
    if (IBAN_LENGTHS[clean.slice(0, 2)] && clean.length === IBAN_LENGTHS[clean.slice(0, 2)]) {
      t = "iban";
    } else if (/^[A-Z0-9]{18}\d{2}$/.test(clean) && clean.length === 20) {
      t = "lei";
    } else if (/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(clean) && (clean.length === 8 || clean.length === 11)) {
      t = "bic";
    } else if (EU_UK_VAT_REGEX[clean.slice(0, 2)] || clean.startsWith("CHE")) {
      t = "vat";
    } else {
      return {
        type: "unknown",
        valid: false,
        normalized: clean,
        details: { length: clean.length },
        errors: ["Could not auto-detect financial ID type (specify 'iban', 'bic', 'lei', or 'vat')"]
      };
    }
  }
  if (t === "iban") return validateIban(clean);
  if (t === "bic" || t === "swift") return validateBic(clean);
  if (t === "lei") return validateLei(clean);
  if (t === "vat") return validateVatId(clean);
  throw new Error(`Unsupported type '${t}'. Use iban, bic, swift, lei, vat, or auto.`);
}

// finmath/src/engines/business-days.ts
function iso(y, m, d) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function parseIsoDate(raw) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || "").trim());
  if (!m) throw new Error(`Invalid date '${raw}' (expected YYYY-MM-DD)`);
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) {
    throw new Error(`Non-existent calendar date '${raw}'`);
  }
  return d;
}
function formatDate(d) {
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}
function addCalendarDays(d, delta) {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}
function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = (h + l - 7 * m + 114) % 31 + 1;
  return new Date(Date.UTC(year, month - 1, day));
}
function nthWeekday(year, month1, weekday, n) {
  const d = new Date(Date.UTC(year, month1 - 1, 1));
  const diff = (weekday - d.getUTCDay() + 7) % 7;
  return addCalendarDays(d, diff + (n - 1) * 7);
}
function lastWeekday(year, month1, weekday) {
  const d = new Date(Date.UTC(year, month1, 0));
  const diff = (d.getUTCDay() - weekday + 7) % 7;
  return addCalendarDays(d, -diff);
}
function observedUsHoliday(d) {
  const wd = d.getUTCDay();
  if (wd === 6) return addCalendarDays(d, -1);
  if (wd === 0) return addCalendarDays(d, 1);
  return d;
}
function observedUkHoliday(d) {
  const wd = d.getUTCDay();
  if (wd === 6) return addCalendarDays(d, 2);
  if (wd === 0) return addCalendarDays(d, 1);
  return d;
}
function getHolidaysForYear(year, calendar) {
  const set = /* @__PURE__ */ new Set();
  const easter = easterSunday(year);
  if (calendar === "US") {
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 0, 1)))));
    set.add(formatDate(nthWeekday(year, 1, 1, 3)));
    set.add(formatDate(nthWeekday(year, 2, 1, 3)));
    set.add(formatDate(addCalendarDays(easter, -2)));
    set.add(formatDate(lastWeekday(year, 5, 1)));
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 5, 19)))));
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 6, 4)))));
    set.add(formatDate(nthWeekday(year, 9, 1, 1)));
    set.add(formatDate(nthWeekday(year, 11, 4, 4)));
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 11, 25)))));
  } else if (calendar === "UK") {
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 0, 1)))));
    set.add(formatDate(addCalendarDays(easter, -2)));
    set.add(formatDate(addCalendarDays(easter, 1)));
    set.add(formatDate(nthWeekday(year, 5, 1, 1)));
    set.add(formatDate(lastWeekday(year, 5, 1)));
    set.add(formatDate(lastWeekday(year, 8, 1)));
    const xmas = new Date(Date.UTC(year, 11, 25));
    const boxing = new Date(Date.UTC(year, 11, 26));
    const obsXmas = observedUkHoliday(xmas);
    let obsBoxing = observedUkHoliday(boxing);
    if (formatDate(obsBoxing) === formatDate(obsXmas)) obsBoxing = addCalendarDays(obsBoxing, 1);
    set.add(formatDate(obsXmas));
    set.add(formatDate(obsBoxing));
  } else if (calendar === "EU_TARGET") {
    set.add(iso(year, 1, 1));
    set.add(formatDate(addCalendarDays(easter, -2)));
    set.add(formatDate(addCalendarDays(easter, 1)));
    set.add(iso(year, 5, 1));
    set.add(iso(year, 12, 25));
    set.add(iso(year, 12, 26));
  } else if (calendar === "SG") {
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 0, 1)))));
    set.add(formatDate(addCalendarDays(easter, -2)));
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 4, 1)))));
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 7, 9)))));
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 11, 25)))));
  } else if (calendar === "JP") {
    set.add(iso(year, 1, 1));
    set.add(formatDate(nthWeekday(year, 1, 1, 2)));
    set.add(iso(year, 2, 11));
    set.add(iso(year, 2, 23));
    set.add(iso(year, 4, 29));
    set.add(iso(year, 5, 3));
    set.add(iso(year, 5, 4));
    set.add(iso(year, 5, 5));
    set.add(formatDate(nthWeekday(year, 7, 1, 3)));
    set.add(iso(year, 8, 11));
    set.add(formatDate(nthWeekday(year, 9, 1, 3)));
    set.add(formatDate(nthWeekday(year, 10, 1, 2)));
    set.add(iso(year, 11, 3));
    set.add(iso(year, 11, 23));
  }
  return set;
}
var WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function calculateBusinessDays(input) {
  const calendar = ["US", "UK", "EU_TARGET", "SG", "JP"].includes(
    String(input.calendar || "US").toUpperCase()
  ) ? String(input.calendar || "US").toUpperCase() : "US";
  const convention = input.convention === "preceding" || input.convention === "modified_following" ? input.convention : "following";
  const customSet = new Set(
    Array.isArray(input.customHolidays) ? input.customHolidays.map((s) => String(s).trim()) : []
  );
  const cache = /* @__PURE__ */ new Map();
  const isHoliday = (d) => {
    const str = formatDate(d);
    if (customSet.has(str)) return true;
    const y = d.getUTCFullYear();
    if (!cache.has(y)) cache.set(y, getHolidaysForYear(y, calendar));
    return cache.get(y).has(str);
  };
  const isBizDay = (d) => {
    const wd = d.getUTCDay();
    return wd !== 0 && wd !== 6 && !isHoliday(d);
  };
  const roll = (d) => {
    if (isBizDay(d)) return d;
    const origMonth = d.getUTCMonth();
    if (convention === "preceding") {
      let cur2 = d;
      while (!isBizDay(cur2)) cur2 = addCalendarDays(cur2, -1);
      return cur2;
    }
    let cur = d;
    while (!isBizDay(cur)) cur = addCalendarDays(cur, 1);
    if (convention === "modified_following" && cur.getUTCMonth() !== origMonth) {
      cur = d;
      while (!isBizDay(cur)) cur = addCalendarDays(cur, -1);
    }
    return cur;
  };
  const start = parseIsoDate(input.startDate);
  if (input.mode === "check") {
    const wd = start.getUTCDay();
    const weekend = wd === 0 || wd === 6;
    const hol = isHoliday(start);
    return {
      mode: "check",
      calendar,
      startDate: formatDate(start),
      isBusinessDay: !weekend && !hol,
      isWeekend: weekend,
      isHoliday: hol,
      weekday: WEEKDAY_NAMES[wd],
      rolledDate: formatDate(roll(start)),
      convention
    };
  }
  if (input.mode === "add") {
    const days = Math.trunc(Number(input.days ?? 0));
    if (!Number.isFinite(days) || Math.abs(days) > 3650) {
      throw new Error("Field 'days' must be an integer between -3650 and 3650");
    }
    let cur = start;
    if (days === 0) {
      cur = roll(cur);
    } else {
      const step = days > 0 ? 1 : -1;
      let remaining = Math.abs(days);
      while (remaining > 0) {
        cur = addCalendarDays(cur, step);
        if (isBizDay(cur)) remaining -= 1;
      }
    }
    const calDays = Math.round((cur.getTime() - start.getTime()) / 864e5);
    return {
      mode: "add",
      calendar,
      startDate: formatDate(start),
      resultDate: formatDate(cur),
      businessDays: days,
      calendarDays: calDays,
      weekday: WEEKDAY_NAMES[cur.getUTCDay()],
      convention
    };
  }
  if (input.mode === "diff") {
    if (!input.endDate) throw new Error("Field 'endDate' is required for mode='diff'");
    const end = parseIsoDate(input.endDate);
    const sign = end.getTime() >= start.getTime() ? 1 : -1;
    const [from, to] = sign === 1 ? [start, end] : [end, start];
    let cur = from;
    let count = 0;
    while (cur.getTime() < to.getTime()) {
      cur = addCalendarDays(cur, 1);
      if (isBizDay(cur)) count += 1;
    }
    const calDays = Math.round((end.getTime() - start.getTime()) / 864e5);
    return {
      mode: "diff",
      calendar,
      startDate: formatDate(start),
      endDate: formatDate(end),
      businessDays: count * sign,
      calendarDays: calDays
    };
  }
  throw new Error("Field 'mode' must be 'add', 'diff', or 'check'");
}
export {
  calculateBusinessDays,
  calculateVatTax,
  validateFinancialId
};
