import { calculateVatTax } from "./engines/vat-tax.js";
import { validateFinancialId } from "./engines/id-validator.js";
import { calculateBusinessDays } from "./engines/business-days.js";
import { claimUsdcApiKey, extractApiKey, lookupApiKeyBalance } from "./keys/usdc-keys.js";
import { D1PolarBillingStore, isPolarApiKey, resolvePolarApiKey } from "./keys/polar-keys.js";
import { handleMcpRequest } from "./mcp/handler.js";
import { getStore, type FinStore } from "./storage/d1.js";
import type { BusinessDaysInput, Env, ValidateIdInput, VatTaxInput } from "./types.js";
import {
  buildAgentCard,
  buildLlmsTxt,
  buildX402DiscoveryJson,
  renderLandingHtml,
} from "./web/landing.js";
import {
  enforceX402Payment,
  sanitizeVerifyReason,
  type X402RouteSpec,
} from "./x402/middleware.js";

export const PAID_ROUTES: Record<string, X402RouteSpec> = {
  "/v1/fin/vat": {
    path: "/v1/fin/vat",
    method: "POST",
    priceMicroUsdc: 1000,
    description:
      "Exact integer-cent VAT/GST/sales-tax calculation across 40+ jurisdictions (EU-27, GB, CH, NO, AU, NZ, JP, SG, CA, AE, IN, US states) with auto EU B2B reverse charge.",
    inputSchema: {
      type: "object",
      required: ["country"],
      properties: {
        country: { type: "string", example: "DE" },
        amount: { type: "number", example: 199.99 },
        items: { type: "array" },
        mode: { type: "string", enum: ["exclusive", "inclusive"], default: "exclusive" },
        rateType: { type: "string", enum: ["standard", "reduced"], default: "standard" },
        sellerCountry: { type: "string" },
        buyerVatId: { type: "string" },
        sellerVatId: { type: "string" },
      },
    },
    outputExample: {
      country: "DE",
      ratePct: 19,
      reverseCharge: false,
      net: 199.99,
      tax: 38,
      gross: 237.99,
    },
  },
  "/v1/fin/validate-id": {
    path: "/v1/fin/validate-id",
    method: "POST",
    priceMicroUsdc: 1000,
    description:
      "Validate ISO 13616 IBAN (75+ countries, MOD-97-10), ISO 9362 SWIFT/BIC, ISO 17442 LEI (MOD-97-10), and EU/UK/CH VAT IDs.",
    inputSchema: {
      type: "object",
      required: ["value"],
      properties: {
        type: { type: "string", enum: ["auto", "iban", "bic", "swift", "lei", "vat"], default: "auto" },
        value: { type: "string", example: "DE89 3704 0044 0532 0130 00" },
      },
    },
    outputExample: {
      type: "iban",
      valid: true,
      normalized: "DE89370400440532013000",
      country: "DE",
    },
  },
  "/v1/fin/business-days": {
    path: "/v1/fin/business-days",
    method: "POST",
    priceMicroUsdc: 1000,
    description:
      "Business-day add, diff, and holiday checks across US (NYSE/Federal), UK, EU_TARGET, SG, and JP calendars with following/preceding/modified_following roll conventions.",
    inputSchema: {
      type: "object",
      required: ["mode", "startDate"],
      properties: {
        mode: { type: "string", enum: ["add", "diff", "check"] },
        startDate: { type: "string", example: "2026-12-23" },
        endDate: { type: "string", example: "2027-01-05" },
        days: { type: "number", example: 5 },
        calendar: { type: "string", enum: ["US", "UK", "EU_TARGET", "SG", "JP"], default: "US" },
        convention: { type: "string", enum: ["following", "preceding", "modified_following"], default: "following" },
        customHolidays: { type: "array", items: { type: "string" } },
      },
    },
    outputExample: {
      mode: "add",
      calendar: "US",
      startDate: "2026-12-23",
      resultDate: "2026-12-31",
      businessDays: 5,
    },
  },
};

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization, X-API-Key",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-FinMath-Balance-MicroUsdc",
  };
}

function jsonRes(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(), ...extra },
  });
}

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(corsHeaders())) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export interface HandlerDeps {
  store?: FinStore;
  fetchFn?: typeof fetch;
}

export async function handleRequest(
  request: Request,
  env: Env,
  deps: HandlerDeps = {}
): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(request.url);
  const baseUrl = `${url.protocol}//${url.host}`;
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const store = deps.store ?? getStore(env.DB);
  const fetchFn = deps.fetchFn ?? fetch;

  if (request.method === "GET" && path === "/") {
    return new Response(renderLandingHtml(baseUrl, env), {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", ...corsHeaders() },
    });
  }

  if (request.method === "GET" && path === "/.well-known/agent.json") {
    return jsonRes(buildAgentCard(baseUrl, env));
  }

  if (request.method === "GET" && path === "/favicon.ico") {
    const bytes = Uint8Array.from(atob("AAABAAEAEBAAAAEAIACKAAAAFgAAAIlQTkcNChoKAAAADUlIRFIAAAAQAAAAEAgGAAAAH/P/YQAAAFFJREFUeNpjUNZ1+k8JZgAR3PziZGHaG2Cx9wcYk2UATDM+Q3AagK4ZlyFYDcCmAZchGAagK3z04gMY4zKE+gZQ7AWqBCJVopEqCYm+eYESDAA40KQwEmzfKgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
    return withCors(new Response(bytes, { status: 200, headers: { "Content-Type": "image/x-icon", "Cache-Control": "public, max-age=86400" } }));
  }

  if (request.method === "GET" && path === "/.well-known/x402.json") {
    return jsonRes(buildX402DiscoveryJson(baseUrl, Object.values(PAID_ROUTES), env));
  }

  if (request.method === "GET" && path === "/.well-known/paidbybots-claim.txt") {
    return withCors(
      new Response("paidbybots-claim: 5e8a68bbd17b889af4d796f19b263097f5142ef60508d26b7a822c15ef2417a8\n", {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }

  if (request.method === "GET" && path === "/.well-known/x402") {
    return jsonRes({
      version: 1,
      resources: Object.values(PAID_ROUTES).map((r) => `${baseUrl}${r.path}`),
    });
  }

  if (request.method === "GET" && path === "/openapi.json") {
    const paths: Record<string, Record<string, unknown>> = {};
    for (const r of Object.values(PAID_ROUTES)) {
      paths[r.path] = {
        [r.method.toLowerCase()]: {
          operationId: r.path.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9]+/g, "_"),
          summary: r.description.slice(0, 100),
          description: r.description,
          requestBody: {
            required: true,
            content: { "application/json": { schema: r.inputSchema } },
          },
          responses: {
            "200": {
              description: "Successful execution",
              content: { "application/json": { schema: { type: "object" }, example: r.outputExample } },
            },
            "402": { description: "Payment Required (x402 v2 Base Mainnet USDC)" },
          },
          "x-payment-info": {
            protocols: [{ x402: {} }],
            price: { mode: "fixed", currency: "USD", amount: (r.priceMicroUsdc / 1_000_000).toFixed(3) },
          },
        },
      };
    }
    return jsonRes({
      openapi: "3.1.0",
      info: {
        title: env.APP_NAME || "FinMath",
        version: env.APP_VERSION || "0.1.0",
        description: "Deterministic VAT/GST/sales-tax math, ISO IBAN/SWIFT/LEI/VAT validator & global business-days calendar.",
        contact: { name: "DigitalFuture", email: "contact@pulauberapi.workers.dev", url: "https://github.com/digitalfuture" },
      },
      servers: [{ url: baseUrl }],
      paths,
    });
  }

  if (request.method === "GET" && path === "/llms.txt") {
    return new Response(buildLlmsTxt(baseUrl, env), {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8", ...corsHeaders() },
    });
  }

  if (request.method === "GET" && path === "/health") {
    const metrics = await store.getMetricsSummary();
    return jsonRes({
      ok: true,
      service: env.APP_NAME || "FinMath",
      version: env.APP_VERSION || "0.1.0",
      x402Enabled: env.X402_ENABLED !== "false",
      network: env.X402_NETWORK || "eip155:8453",
      storage: env.DB ? "d1" : "memory",
      metrics,
      timestamp: new Date().toISOString(),
    });
  }

  if (request.method === "POST" && path === "/v1/keys/claim") {
    let body: { txHash?: string; apiKey?: string };
    try {
      body = (await request.json()) as { txHash?: string; apiKey?: string };
    } catch {
      return jsonRes({ error: "Invalid JSON body" }, 400);
    }
    const claim = await claimUsdcApiKey(body, env, store, fetchFn);
    await store.recordMetric("/v1/keys/claim", claim.ok ? "free" : "error");
    return jsonRes(claim, claim.status);
  }

  if (request.method === "GET" && path === "/v1/keys/balance") {
    const apiKey = extractApiKey(request);
    if (!apiKey) {
      return jsonRes({ error: "Provide X-API-Key: fm_live_... or DF_LIVE_-... or Authorization: Bearer fm_live_..." }, 401);
    }
    let rec = null;
    if (isPolarApiKey(apiKey)) {
      const billingStore = env.BILLING_DB ? new D1PolarBillingStore(env.BILLING_DB) : store;
      const resolved = await resolvePolarApiKey(apiKey, billingStore, fetchFn);
      if (!resolved.ok || !resolved.record) {
        return jsonRes({ error: "API key not found or inactive.", reason: resolved.reason || "api_key_invalid" }, 404);
      }
      rec = resolved.record;
    } else {
      rec = await lookupApiKeyBalance(apiKey, store);
    }
    if (!rec) return jsonRes({ error: "API key not found" }, 404);
    await store.recordMetric("/v1/keys/balance", "free");
    return jsonRes({
      keyPrefix: rec.keyPrefix,
      balanceMicroUsdc: rec.balanceMicroUsdc,
      balanceUsd: Number((rec.balanceMicroUsdc / 1e6).toFixed(6)),
      totalDepositedMicroUsdc: rec.totalDepositedMicroUsdc,
      totalDepositedUsd: Number((rec.totalDepositedMicroUsdc / 1e6).toFixed(6)),
      totalSpentMicroUsdc: rec.totalSpentMicroUsdc,
      totalSpentUsd: Number((rec.totalSpentMicroUsdc / 1e6).toFixed(6)),
      callsCount: rec.callsCount,
      createdAt: rec.createdAt,
      lastUsedAt: rec.lastUsedAt,
    });
  }

  if (request.method === "POST" && path === "/mcp") {
    return withCors(await handleMcpRequest(request, env, store, PAID_ROUTES, fetchFn));
  }

  // Free demo endpoint (single-line VAT calculation preview)
  if (request.method === "POST" && path === "/demo/finmath") {
    let body: VatTaxInput;
    try {
      body = (await request.json()) as VatTaxInput;
    } catch {
      return jsonRes({ error: "Invalid JSON body" }, 400);
    }
    if (Array.isArray(body.items) && body.items.length > 2) {
      return jsonRes({ error: "Free demo is limited to 2 items. Use POST /v1/fin/vat ($0.001 USDC)." }, 400);
    }
    try {
      const result = calculateVatTax(body);
      await store.recordMetric("/demo/finmath", "free");
      return jsonRes({ demo: true, ...result });
    } catch (err) {
      return jsonRes({ error: err instanceof Error ? err.message : "Invalid input" }, 400);
    }
  }

  const paidSpec = PAID_ROUTES[path];
  if (paidSpec && request.method === paidSpec.method) {
    const pay = await enforceX402Payment(request, paidSpec, env, fetchFn, { store });
    if (!pay.allowed && pay.response402) {
      if (pay.verifyRejected) {
        const reason = sanitizeVerifyReason(pay.verifyReason);
        await store.recordMetric(`${path}:verify_rejected:${reason}`, "error");
      } else {
        await store.recordMetric(path, "challenge_402");
      }
      return withCors(pay.response402);
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonRes({ error: "Invalid JSON body (not charged)" }, 400);
    }

    let result: unknown;
    try {
      if (path === "/v1/fin/vat") {
        result = calculateVatTax(body as unknown as VatTaxInput);
      } else if (path === "/v1/fin/validate-id") {
        result = validateFinancialId(body as unknown as ValidateIdInput);
      } else {
        result = calculateBusinessDays(body as unknown as BusinessDaysInput);
      }
    } catch (err) {
      await store.recordMetric(path, "error");
      return jsonRes({ error: err instanceof Error ? err.message : "Calculation error (not charged)" }, 400);
    }

    const extra: Record<string, string> = {};
    if (pay.paid && pay.settle) {
      const settled = await pay.settle();
      if (settled.paymentResponseHeader) extra["PAYMENT-RESPONSE"] = settled.paymentResponseHeader;
      if (settled.remainingBalanceMicroUsdc !== undefined) {
        extra["X-FinMath-Balance-MicroUsdc"] = String(settled.remainingBalanceMicroUsdc);
      }
      const metricRoute = pay.paymentMethod === "api_key" ? `${path}:key` : path;
      await store.recordMetric(metricRoute, "paid", settled.ok ? paidSpec.priceMicroUsdc : 0);
    } else {
      await store.recordMetric(path, "free");
    }

    return jsonRes(result, 200, extra);
  }

  return jsonRes({ error: "Not found", discovery: `${baseUrl}/.well-known/x402.json` }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
};
