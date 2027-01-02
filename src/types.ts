export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface Env {
  DB?: D1DatabaseLike;
  BILLING_DB?: D1DatabaseLike;
  APP_NAME?: string;
  APP_VERSION?: string;
  X402_NETWORK?: string;
  X402_ASSET?: string;
  X402_FACILITATOR_URL?: string;
  X402_FACILITATOR_AUTH?: string;
  CDP_API_KEY_ID?: string;
  CDP_API_KEY_SECRET?: string;
  PAY_TO_ADDRESS?: string;
  SOLANA_PAY_TO_ADDRESS?: string;
  SOLANA_FEE_PAYER?: string;
  X402_ENABLED?: string;
  BASE_RPC_URL?: string;
}

export interface VatLineItem {
  label?: string;
  amount: number;
  rateType?: "standard" | "reduced";
}

export interface VatTaxInput {
  country: string;
  amount?: number;
  items?: VatLineItem[];
  mode?: "exclusive" | "inclusive";
  rateType?: "standard" | "reduced";
  sellerCountry?: string;
  buyerVatId?: string;
  sellerVatId?: string;
}

export type FinancialIdType = "iban" | "bic" | "swift" | "lei" | "vat" | "auto";

export interface ValidateIdInput {
  type?: FinancialIdType;
  value: string;
}

export type BusinessCalendar = "US" | "UK" | "EU_TARGET" | "SG" | "JP";
export type RollConvention = "following" | "preceding" | "modified_following";

export interface BusinessDaysInput {
  mode: "add" | "diff" | "check";
  startDate: string;
  endDate?: string;
  days?: number;
  calendar?: BusinessCalendar;
  convention?: RollConvention;
  customHolidays?: string[];
}
