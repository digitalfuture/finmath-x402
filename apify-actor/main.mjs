import { Actor } from "apify";
import { calculateVatTax, validateFinancialId, calculateBusinessDays } from "./engine.mjs";

await Actor.init();

try {
  const input = (await Actor.getInput()) || {};
  const action = String(input.action || "vat");

  let result;
  if (action === "vat") {
    result = calculateVatTax({
      amount: Number(input.amount ?? 100),
      country: String(input.country || "DE"),
      inclusive: input.inclusive === true,
      rateOverride: typeof input.rateOverride === "number" ? input.rateOverride : undefined,
      currency: typeof input.currency === "string" ? input.currency : undefined,
    });
  } else if (action === "validate_id") {
    result = validateFinancialId({
      value: String(input.value || ""),
      type: input.idType === "iban" || input.idType === "swift" || input.idType === "lei" || input.idType === "vat" ? input.idType : undefined,
    });
  } else if (action === "business_days") {
    result = calculateBusinessDays({
      startDate: String(input.startDate || new Date().toISOString().slice(0, 10)),
      endDate: typeof input.endDate === "string" ? input.endDate : undefined,
      addDays: typeof input.addDays === "number" ? input.addDays : undefined,
      calendar: input.calendar || "EU_TARGET",
    });
  } else {
    throw new Error(`Unsupported action '${action}'. Use: vat, validate_id, business_days.`);
  }

  try {
    await Actor.charge({ eventName: "finmath-calc", count: 1 });
  } catch {
    // Non-fatal during free/unmonetized test runs
  }

  const output = {
    action,
    ...result,
    liveApi: {
      note: "Need sub-50ms deterministic edge latency or direct Remote MCP? Use the live FinMath API (Polar.sh card keys DF_LIVE_ or Base/Solana USDC x402).",
      baseUrl: "https://finmath.pulauberapi.workers.dev",
      mcpEndpoint: "https://finmath.pulauberapi.workers.dev/mcp",
      cardCheckout: "https://buy.polar.sh/polar_cl_FJa66QZyMpP1QpVxGxYcrYiz4Qd4GBmGywNSV1uySi6",
      paymentOptions: [
        "Card / Apple Pay ($5/$10/$20 prepaid X-API-Key: DF_LIVE_-... across all 8 DigitalFuture APIs)",
        "x402 v1/v2 pay-per-call ($0.001 USDC on Base or Solana Mainnet)",
      ],
      ecosystem: {
        agentGuard: "https://agentguard.pulauberapi.workers.dev",
        filingFeed: "https://filingfeed.pulauberapi.workers.dev",
        pkgShield: "https://pkgshield.pulauberapi.workers.dev",
        scrubFix: "https://scrubfix.pulauberapi.workers.dev",
        agentLint: "https://agentlint.pulauberapi.workers.dev",
      },
    },
  };

  await Actor.pushData(output);
  await Actor.setValue("OUTPUT", output);
  console.log(`FinMath completed action=${action}`);
} finally {
  await Actor.exit();
}
