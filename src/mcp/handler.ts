import type { BusinessDaysInput, Env, ValidateIdInput, VatTaxInput } from "../types.js";
import type { FinStore } from "../storage/d1.js";
import { calculateVatTax } from "../engines/vat-tax.js";
import { validateFinancialId } from "../engines/id-validator.js";
import { calculateBusinessDays } from "../engines/business-days.js";
import {
  enforceX402Payment,
  sanitizeVerifyReason,
  type X402RouteSpec,
} from "../x402/middleware.js";
import { claimUsdcApiKey } from "../keys/usdc-keys.js";
import { POLAR_CHECKOUT_URL } from "../keys/polar-keys.js";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: "finmath_info",
    title: "FinMath Info & Pricing",
    description:
      "Free tool returning FinMath capabilities, supported jurisdictions/calendars, and pricing in Base Mainnet USDC (x402 v1/v2 or prepaid fm_live_ API key).",
    inputSchema: { type: "object", properties: {} },
    annotations: { title: "FinMath Info & Pricing", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "claim_usdc_api_key",
    title: "Claim Prepaid Base USDC API Key",
    description:
      "Free tool to claim or top up a self-serve prepaid API key from a Base Mainnet USDC transfer (>= $0.10 USDC) for clients without an x402 wallet.",
    inputSchema: {
      type: "object",
      required: ["txHash"],
      properties: {
        txHash: { type: "string", description: "Base Mainnet USDC transfer tx hash (0x...)" },
        apiKey: { type: "string", description: "Optional existing fm_live_... key to top up" },
      },
    },
    annotations: { title: "Claim Prepaid Base USDC API Key", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
  {
    name: "calculate_vat_tax",
    title: "Calculate Global VAT/GST/Sales Tax",
    description:
      "Paid ($0.001 USDC via x402 or X-API-Key). Exact integer-cent VAT/GST/Sales Tax math across 40+ jurisdictions (EU-27, GB, CH, NO, AU, NZ, JP, SG, CA, AE, IN, US states) with automatic EU B2B reverse-charge detection.",
    inputSchema: {
      type: "object",
      required: ["country"],
      properties: {
        country: { type: "string", description: "ISO code (e.g. DE, FR, GB, US-CA, SG, JP)" },
        amount: { type: "number" },
        items: { type: "array" },
        mode: { type: "string", enum: ["exclusive", "inclusive"], default: "exclusive" },
        rateType: { type: "string", enum: ["standard", "reduced"], default: "standard" },
        sellerCountry: { type: "string" },
        buyerVatId: { type: "string" },
        sellerVatId: { type: "string" },
      },
    },
    annotations: { title: "Calculate Global VAT/GST/Sales Tax", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "validate_financial_id",
    title: "Validate IBAN, SWIFT/BIC, LEI & VAT ID",
    description:
      "Paid ($0.001 USDC via x402 or X-API-Key). Deterministic validator for ISO 13616 IBAN (75+ countries, MOD-97-10), ISO 9362 SWIFT/BIC, ISO 17442 LEI (MOD-97-10), and EU/UK/CH VAT IDs.",
    inputSchema: {
      type: "object",
      required: ["value"],
      properties: {
        type: { type: "string", enum: ["auto", "iban", "bic", "swift", "lei", "vat"], default: "auto" },
        value: { type: "string" },
      },
    },
    annotations: { title: "Validate IBAN, SWIFT/BIC, LEI & VAT ID", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "calculate_business_days",
    title: "Calculate Business Days & Holidays",
    description:
      "Paid ($0.001 USDC via x402 or X-API-Key). Settlement/business-day add, diff, and holiday check across US (NYSE/Federal), UK, EU_TARGET, SG, and JP calendars with following/preceding/modified_following roll conventions.",
    inputSchema: {
      type: "object",
      required: ["mode", "startDate"],
      properties: {
        mode: { type: "string", enum: ["add", "diff", "check"] },
        startDate: { type: "string", description: "YYYY-MM-DD" },
        endDate: { type: "string", description: "YYYY-MM-DD (for diff)" },
        days: { type: "number", description: "Business days to add/subtract (for add)" },
        calendar: { type: "string", enum: ["US", "UK", "EU_TARGET", "SG", "JP"], default: "US" },
        convention: { type: "string", enum: ["following", "preceding", "modified_following"], default: "following" },
        customHolidays: { type: "array", items: { type: "string" } },
      },
    },
    annotations: { title: "Calculate Business Days & Holidays", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

const TOOL_ROUTE_MAP: Record<string, string> = {
  calculate_vat_tax: "/v1/fin/vat",
  validate_financial_id: "/v1/fin/validate-id",
  calculate_business_days: "/v1/fin/business-days",
};

function rpcOk(
  id: string | number | null | undefined,
  result: unknown,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extraHeaders },
  });
}

function rpcErr(
  id: string | number | null | undefined,
  code: number,
  message: string,
  status = 200
): Response {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }),
    { status, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}

export async function handleMcpRequest(
  request: Request,
  env: Env,
  store: FinStore,
  paidRoutes: Record<string, X402RouteSpec>,
  fetchFn: typeof fetch = fetch
): Promise<Response> {
  let body: JsonRpcRequest;
  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return rpcErr(null, -32700, "Parse error: invalid JSON", 400);
  }

  if (body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcErr(body.id, -32600, "Invalid JSON-RPC 2.0 request", 400);
  }

  if (body.method === "initialize") {
    return rpcOk(body.id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: {} },
      serverInfo: {
        name: env.APP_NAME || "FinMath",
        version: env.APP_VERSION || "0.1.0",
      },
    });
  }

  if (body.method === "ping") return rpcOk(body.id, {});
  if (body.method === "tools/list") return rpcOk(body.id, { tools: MCP_TOOLS });

  if (body.method === "tools/call") {
    const params = body.params ?? {};
    const toolName = String(params.name ?? "");
    const args = (params.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "finmath_info") {
      await store.recordMetric("/mcp:finmath_info", "free");
      return rpcOk(body.id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                name: env.APP_NAME || "FinMath",
                version: env.APP_VERSION || "0.1.0",
                network: env.X402_NETWORK || "eip155:8453",
                asset: "USDC",
                payTo: env.PAY_TO_ADDRESS || "",
                paidTools: {
                  calculate_vat_tax: "$0.001",
                  validate_financial_id: "$0.001",
                  calculate_business_days: "$0.001",
                },
                cardPaymentUrl: POLAR_CHECKOUT_URL,
                paymentMethods: [
                  "x402 v2 / v1 (Base USDC eip155:8453 & Solana USDC solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp) via PAYMENT-SIGNATURE / X-PAYMENT or MCP params._meta['x402/payment']",
                  "Prepaid Base USDC API Key (X-API-Key: fm_live_... via claim_usdc_api_key)",
                  `Card / Apple Pay Prepaid Key (X-API-Key: DF_LIVE_-... via ${POLAR_CHECKOUT_URL} — works across all 8 DigitalFuture services)`,
                ],
                prepaidApiKeys: {
                  prefix: "fm_live_",
                  minDepositUsd: 0.1,
                  claimTool: "claim_usdc_api_key",
                },
              },
              null,
              2
            ),
          },
        ],
      });
    }

    if (toolName === "claim_usdc_api_key") {
      const claim = await claimUsdcApiKey(
        {
          txHash: typeof args.txHash === "string" ? args.txHash : undefined,
          apiKey: typeof args.apiKey === "string" ? args.apiKey : undefined,
        },
        env,
        store,
        fetchFn
      );
      await store.recordMetric("/mcp:claim_usdc_api_key", claim.ok ? "free" : "error");
      return rpcOk(body.id, {
        isError: !claim.ok,
        content: [{ type: "text", text: JSON.stringify(claim, null, 2) }],
      });
    }

    const mappedRoute = TOOL_ROUTE_MAP[toolName];
    const baseSpec = mappedRoute ? paidRoutes[mappedRoute] : undefined;
    if (!baseSpec) {
      return rpcErr(body.id, -32601, `Unknown MCP tool: ${toolName}`);
    }

    const spec: X402RouteSpec = {
      ...baseSpec,
      path: `/mcp#${toolName}`,
      description: `FinMath MCP tool ${toolName}`,
    };

    const rpcMeta =
      params._meta && typeof params._meta === "object"
        ? (params._meta as Record<string, unknown>)
        : undefined;
    const pay = await enforceX402Payment(request, spec, env, fetchFn, { store, rpcMeta });
    if (!pay.allowed && pay.response402) {
      if (pay.verifyRejected) {
        const reason = sanitizeVerifyReason(pay.verifyReason);
        await store.recordMetric(`/mcp:${toolName}:verify_rejected:${reason}`, "error");
      } else {
        await store.recordMetric(`/mcp:${toolName}`, "challenge_402");
      }
      return pay.response402;
    }

    let result: unknown;
    try {
      if (toolName === "calculate_vat_tax") {
        result = calculateVatTax(args as unknown as VatTaxInput);
      } else if (toolName === "validate_financial_id") {
        result = validateFinancialId(args as unknown as ValidateIdInput);
      } else {
        result = calculateBusinessDays(args as unknown as BusinessDaysInput);
      }
    } catch (err) {
      await store.recordMetric(`/mcp:${toolName}`, "error");
      return rpcErr(body.id, -32000, err instanceof Error ? err.message : "Tool execution failed");
    }

    const extraHeaders: Record<string, string> = {};
    if (pay.paid && pay.settle) {
      const settled = await pay.settle();
      if (settled.paymentResponseHeader) {
        extraHeaders["PAYMENT-RESPONSE"] = settled.paymentResponseHeader;
      }
      if (settled.remainingBalanceMicroUsdc !== undefined) {
        extraHeaders["X-FinMath-Balance-MicroUsdc"] = String(settled.remainingBalanceMicroUsdc);
      }
      const metricRoute = pay.paymentMethod === "api_key" ? `/mcp:${toolName}:key` : `/mcp:${toolName}`;
      await store.recordMetric(metricRoute, "paid", settled.ok ? spec.priceMicroUsdc : 0);
    } else {
      await store.recordMetric(`/mcp:${toolName}`, "free");
    }

    return rpcOk(
      body.id,
      { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] },
      extraHeaders
    );
  }

  return rpcErr(body.id, -32601, `Method not found: ${body.method}`);
}
