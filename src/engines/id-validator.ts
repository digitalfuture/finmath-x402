import type { FinancialIdType, ValidateIdInput } from "../types.js";

// ISO 13616 IBAN lengths by country code
const IBAN_LENGTHS: Record<string, number> = {
  AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BY: 28, BE: 16, BA: 20, BR: 29, BG: 22,
  CR: 22, HR: 21, CY: 28, CZ: 24, DK: 18, DO: 28, EG: 29, SV: 28, EE: 20, FO: 18,
  FI: 18, FR: 27, GE: 22, DE: 22, GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26,
  IQ: 23, IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20, XK: 20, KW: 30, LV: 21, LB: 28,
  LY: 25, LI: 21, LT: 20, LU: 20, MK: 19, MT: 31, MR: 27, MU: 30, MC: 27, MD: 24,
  ME: 22, NL: 18, NO: 15, PK: 24, PS: 29, PL: 28, PT: 25, QA: 29, RO: 24, LC: 32,
  SM: 27, ST: 25, SA: 24, RS: 22, SC: 31, SK: 24, SI: 19, ES: 24, SE: 24, CH: 21,
  TN: 24, TR: 26, UA: 29, AE: 23, GB: 22, VA: 22, VG: 24,
};

const EU_UK_VAT_REGEX: Record<string, RegExp> = {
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
  CH: /^CHE\d{9}(MWST|TVA|IVA)$/,
};

function mod97(input: string): number {
  let digits = "";
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const code = ch.charCodeAt(0);
    if (code >= 48 && code <= 57) {
      digits += ch;
    } else if (code >= 65 && code <= 90) {
      digits += String(code - 55); // A=10 .. Z=35
    } else {
      return -1;
    }
  }
  return Number(BigInt(digits) % 97n);
}

export interface ValidateIdResult {
  type: "iban" | "bic" | "lei" | "vat" | "unknown";
  valid: boolean;
  normalized: string;
  formatted?: string;
  country?: string;
  details: Record<string, string | number | boolean>;
  errors: string[];
}

function validateIban(clean: string): ValidateIdResult {
  const errors: string[] = [];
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
      mod97Valid: checksumOk,
    },
    errors,
  };
}

function validateBic(clean: string): ValidateIdResult {
  const errors: string[] = [];
  const re = /^([A-Z]{4})([A-Z]{2})([A-Z0-9]{2})([A-Z0-9]{3})?$/;
  const m = clean.match(re);
  if (!m) {
    errors.push("SWIFT/BIC must be 8 or 11 characters: 4 bank + 2 country + 2 location + optional 3 branch");
    return {
      type: "bic",
      valid: false,
      normalized: clean,
      details: { length: clean.length },
      errors,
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
      isTestBic: locationCode.endsWith("0"),
    },
    errors: [],
  };
}

function validateLei(clean: string): ValidateIdResult {
  const errors: string[] = [];
  if (!/^[A-Z0-9]{18}\d{2}$/.test(clean)) {
    errors.push("ISO 17442 LEI must be 20 alphanumeric characters ending in 2 check digits");
    return {
      type: "lei",
      valid: false,
      normalized: clean,
      details: { length: clean.length },
      errors,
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
      mod97Valid: checksumOk,
    },
    errors,
  };
}

function validateVatId(clean: string): ValidateIdResult {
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
      errors: [`No VAT ID pattern registered for prefix '${effectiveCode}'`],
    };
  }
  const ok = regex.test(clean);
  return {
    type: "vat",
    valid: ok,
    normalized: clean,
    country: effectiveCode,
    details: { formatSupported: true, patternMatched: ok },
    errors: ok ? [] : [`Value does not match ${effectiveCode} VAT ID format`],
  };
}

export function validateFinancialId(input: ValidateIdInput): ValidateIdResult {
  if (typeof input.value !== "string" || !input.value.trim()) {
    throw new Error("Field 'value' must be a non-empty string");
  }
  const clean = input.value.toUpperCase().replace(/[\s\-_.]+/g, "");
  let t: FinancialIdType = (input.type || "auto").toLowerCase() as FinancialIdType;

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
        errors: ["Could not auto-detect financial ID type (specify 'iban', 'bic', 'lei', or 'vat')"],
      };
    }
  }

  if (t === "iban") return validateIban(clean);
  if (t === "bic" || t === "swift") return validateBic(clean);
  if (t === "lei") return validateLei(clean);
  if (t === "vat") return validateVatId(clean);
  throw new Error(`Unsupported type '${t}'. Use iban, bic, swift, lei, vat, or auto.`);
}
