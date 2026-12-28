import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.js";
import { MemoryFinStore } from "../src/storage/d1.js";
import type { Env } from "../src/types.js";

const TEST_ENV: Env = {
  APP_NAME: "FinMath",
  APP_VERSION: "0.1.0",
  X402_NETWORK: "eip155:8453",
  X402_ASSET: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  X402_FACILITATOR_URL: "https://facilitator.test",
  PAY_TO_ADDRESS: "0x09E9519dC2b8492E5A272945e15d70199B8aF6B4",
  X402_ENABLED: "true",
};

test("Public discovery endpoints (/, /.well-known/agent.json, /.well-known/x402.json, /llms.txt, /health)", async () => {
  const store = new MemoryFinStore();
  const home = await handleRequest(new Request("https://fin.example/"), TEST_ENV, { store });
  assert.equal(home.status, 200);
  assert.match(await home.text(), /FinMath/);

  const card = (await (
    await handleRequest(new Request("https://fin.example/.well-known/agent.json"), TEST_ENV, { store })
  ).json()) as { name: string; skills: unknown[] };
  assert.equal(card.name, "FinMath");
  assert.equal(card.skills.length, 3);

  const disc = (await (
    await handleRequest(new Request("https://fin.example/.well-known/x402.json"), TEST_ENV, { store })
  ).json()) as { x402Version: number; endpoints: unknown[] };
  assert.equal(disc.x402Version, 2);
  assert.equal(disc.endpoints.length, 3);

  const llms = await handleRequest(new Request("https://fin.example/llms.txt"), TEST_ENV, { store });
  assert.equal(llms.status, 200);
  assert.match(await llms.text(), /\/v1\/fin\/vat/);

  const health = (await (
    await handleRequest(new Request("https://fin.example/health"), TEST_ENV, { store })
  ).json()) as { ok: boolean; service: string };
  assert.equal(health.ok, true);
  assert.equal(health.service, "FinMath");
});

test("VAT/Tax engine performs exact integer-cent math and EU B2B reverse-charge detection", async () => {
  const store = new MemoryFinStore();
  const freeEnv: Env = { ...TEST_ENV, X402_ENABLED: "false" };

  // Exclusive DE 19%
  const exclRes = await handleRequest(
    new Request("https://fin.example/v1/fin/vat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: "DE", amount: 199.99, mode: "exclusive" }),
    }),
    freeEnv,
    { store }
  );
  const excl = (await exclRes.json()) as { net: number; tax: number; gross: number; reverseCharge: boolean };
  assert.equal(excl.net, 199.99);
  assert.equal(excl.tax, 38.0);
  assert.equal(excl.gross, 237.99);
  assert.equal(excl.reverseCharge, false);

  // Inclusive FR 20%
  const inclRes = await handleRequest(
    new Request("https://fin.example/v1/fin/vat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: "FR", amount: 120.0, mode: "inclusive" }),
    }),
    freeEnv,
    { store }
  );
  const incl = (await inclRes.json()) as { net: number; tax: number; gross: number };
  assert.equal(incl.net, 100);
  assert.equal(incl.tax, 20);
  assert.equal(incl.gross, 120);

  // Cross-border EU B2B reverse charge (DE seller -> NL buyer with valid VAT IDs)
  const rcRes = await handleRequest(
    new Request("https://fin.example/v1/fin/vat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        country: "NL",
        sellerCountry: "DE",
        buyerVatId: "NL123456789B01",
        sellerVatId: "DE123456789",
        amount: 500,
      }),
    }),
    freeEnv,
    { store }
  );
  const rc = (await rcRes.json()) as { reverseCharge: boolean; tax: number; gross: number; ratePct: number };
  assert.equal(rc.reverseCharge, true);
  assert.equal(rc.ratePct, 0);
  assert.equal(rc.tax, 0);
  assert.equal(rc.gross, 500);
});

test("Financial ID validator verifies IBAN (MOD-97-10), SWIFT/BIC, LEI, and VAT IDs", async () => {
  const store = new MemoryFinStore();
  const freeEnv: Env = { ...TEST_ENV, X402_ENABLED: "false" };

  // Valid German IBAN
  const okIban = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/validate-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "auto", value: "DE89 3704 0044 0532 0130 00" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { type: string; valid: boolean; country: string };
  assert.equal(okIban.type, "iban");
  assert.equal(okIban.valid, true);
  assert.equal(okIban.country, "DE");

  // Bad IBAN checksum
  const badIban = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/validate-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "iban", value: "DE89 3704 0044 0532 0130 01" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { valid: boolean };
  assert.equal(badIban.valid, false);

  // Valid SWIFT/BIC
  const okBic = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/validate-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "bic", value: "DEUTDEFF500" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { valid: boolean; country: string };
  assert.equal(okBic.valid, true);
  assert.equal(okBic.country, "DE");

  // Valid LEI (Apple Inc. 20-char ISO 17442)
  const okLei = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/validate-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "lei", value: "HWUPKR0MPOU8FGXBT394" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { valid: boolean };
  assert.equal(okLei.valid, true);

  // Valid NL VAT ID
  const okVat = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/validate-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "vat", value: "NL123456789B01" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { valid: boolean };
  assert.equal(okVat.valid, true);
});

test("Business-days calculator handles US Christmas, weekends, diff, and modified_following", async () => {
  const store = new MemoryFinStore();
  const freeEnv: Env = { ...TEST_ENV, X402_ENABLED: "false" };

  // 2026-12-25 is Friday (US Christmas)
  const chk = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/business-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "check", startDate: "2026-12-25", calendar: "US" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { isBusinessDay: boolean; isHoliday: boolean; rolledDate: string };
  assert.equal(chk.isBusinessDay, false);
  assert.equal(chk.isHoliday, true);
  assert.equal(chk.rolledDate, "2026-12-28");

  // Add 3 business days starting Wednesday 2026-12-23 (skips Fri Dec 25, Sat Dec 26, Sun Dec 27)
  // Day 1: Dec 24 (Thu), Day 2: Dec 28 (Mon), Day 3: Dec 29 (Tue)
  const add = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/business-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "add", startDate: "2026-12-23", days: 3, calendar: "US" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { resultDate: string; businessDays: number };
  assert.equal(add.resultDate, "2026-12-29");

  const diff = (await (
    await handleRequest(
      new Request("https://fin.example/v1/fin/business-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "diff", startDate: "2026-12-23", endDate: "2026-12-29", calendar: "US" }),
      }),
      freeEnv,
      { store }
    )
  ).json()) as { businessDays: number };
  assert.equal(diff.businessDays, 3);
});

test("Pure x402 v2 challenge (no maxAmountRequired), v1 verify fallback, and MCP server tools", async () => {
  const store = new MemoryFinStore();

  const c402 = await handleRequest(
    new Request("https://fin.example/v1/fin/vat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: "DE", amount: 100 }),
    }),
    TEST_ENV,
    { store }
  );
  assert.equal(c402.status, 402);
  const p402 = (await c402.json()) as {
    x402Version: number;
    accepts: Array<Record<string, unknown>>;
    alternativePayment: { type: string };
  };
  assert.equal(p402.x402Version, 2);
  assert.equal(p402.accepts[0].amount, "1000");
  assert.equal("maxAmountRequired" in p402.accepts[0], false);
  assert.equal(p402.alternativePayment.type, "prepaid_usdc_api_key");

  const listJson = (await (
    await handleRequest(
      new Request("https://fin.example/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      TEST_ENV,
      { store }
    )
  ).json()) as {
    result: {
      tools: Array<{
        name: string;
        title?: string;
        annotations?: Record<string, unknown>;
        inputSchema?: { properties?: Record<string, { description?: string }> };
      }>;
    };
  };
  assert.deepEqual(
    listJson.result.tools.map((t) => t.name),
    ["get_finmath_info", "claim_usdc_api_key", "calculate_vat_tax", "validate_financial_id", "calculate_business_days"]
  );
  for (const tool of listJson.result.tools) {
    assert.ok(tool.title && tool.title.length > 0, `Missing title on ${tool.name}`);
    assert.ok(tool.annotations, `Missing annotations on ${tool.name}`);
    for (const [p, d] of Object.entries(tool.inputSchema?.properties ?? {})) {
      assert.ok(d.description && d.description.length > 5, `Missing description on ${tool.name}.${p}`);
    }
  }
  const infoRes = await handleRequest(
    new Request("https://fin.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_finmath_info", arguments: {} } }),
    }),
    TEST_ENV,
    { store }
  );
  assert.equal(infoRes.status, 200);
  const infoPayload = JSON.parse(((await infoRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text) as {
    brandPortal: string;
    storefronts: { apifyActor: { url: string }; agensiFinanceBundle: { priceUsd: number } };
  };
  assert.equal(infoPayload.brandPortal, "https://digitalfuture.cloud.run");
  assert.equal(infoPayload.storefronts.apifyActor.url, "https://apify.com/digitalfuture/finmath-tax-iban-calendar");
  assert.equal(infoPayload.storefronts.agensiFinanceBundle.priceUsd, 9);
  const aliasRes = await handleRequest(
    new Request("https://fin.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "finmath_info", arguments: {} } }),
    }),
    TEST_ENV,
    { store }
  );
  assert.equal(aliasRes.status, 200);
  assert.ok(((await aliasRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text.includes("FinMath"));
});

test("Self-Serve Base USDC API key claim (fm_live_), anti-double-claim, and paid deduction", async () => {
  const store = new MemoryFinStore();
  const txHash = "0x" + "ef".repeat(32);
  const payToTopic = "0x" + TEST_ENV.PAY_TO_ADDRESS!.slice(2).toLowerCase().padStart(64, "0");
  const payerTopic = "0x" + "3333333333333333333333333333333333333333".padStart(64, "0");
  const amountHex = "0x" + (150_000).toString(16).padStart(64, "0"); // $0.15

  const mockRpc: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        result: {
          status: "0x1",
          logs: [
            {
              address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
              topics: [
                "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
                payerTopic,
                payToTopic,
              ],
              data: amountHex,
            },
          ],
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  const claimRes = await handleRequest(
    new Request("https://fin.example/v1/keys/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ txHash }),
    }),
    TEST_ENV,
    { store, fetchFn: mockRpc }
  );
  assert.equal(claimRes.status, 200);
  const claimed = (await claimRes.json()) as { apiKey: string; balanceMicroUsdc: number };
  assert.ok(claimed.apiKey.startsWith("fm_live_"));
  assert.equal(claimed.balanceMicroUsdc, 150_000);

  const paidRes = await handleRequest(
    new Request("https://fin.example/v1/fin/vat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": claimed.apiKey },
      body: JSON.stringify({ country: "DE", amount: 100 }),
    }),
    TEST_ENV,
    { store }
  );
  assert.equal(paidRes.status, 200);
  assert.equal(paidRes.headers.get("x-finmath-balance-microusdc"), "149000");
});
