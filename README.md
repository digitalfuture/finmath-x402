# FinMath — Deterministic VAT/Tax, IBAN/SWIFT/LEI Validator & Business Days (`x402` + Remote MCP)

[![FinMath — Serverdex Report Card](https://serverdex.io/server/io-github-digitalfuture-finmath-x402/report-badge.svg)](https://serverdex.io/server/io-github-digitalfuture-finmath-x402?utm_source=report-badge)
[![FinMath MCP on mcprush](https://mcprush.com/badge/finmath-vat-tax-iban-lei-validator-business-d-mcp/card.svg)](https://mcprush.com/to/finmath-vat-tax-iban-lei-validator-business-d-mcp?ref=badge)

<!-- QUICK_PAY_START -->
## Quick Payment Options (Card or Crypto)

- **💳 Card / Apple Pay (No crypto wallet required):** Buy a prepaid credit pack (**$5 / $10 / $20**, never expires) via [**Polar.sh Checkout**](https://buy.polar.sh/polar_cl_FJa66QZyMpP1QpVxGxYcrYiz4Qd4GBmGywNSV1uySi6) and pass `X-API-Key: DF_LIVE_-...` across **all 11 DigitalFuture REST API & Remote MCP services**.
- **⚡ Dual-Rail `x402` USDC (Pay-Per-Call, Zero API Key):**
  - **Base Mainnet (`eip155:8453`):** `0x09E9519dC2b8492E5A272945e15d70199B8aF6B4`
  - **Solana Mainnet (`solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`):** `5Krb4iAfhSUapx3Bq6P21WDRLGgCkpGPfHMexaM1kqKy`
- **Apify Store (`$0.01`/calc):** https://apify.com/digitalfuture/finmath-tax-iban-calendar
- **🚀 30-Second Quickstart (Claude Code, Cursor, LangGraph, OpenAI Agents):** https://github.com/digitalfuture/mcp-x402-quickstart
- **Agents Index (Verified + Partner):** [io.github.digitalfuture/finmath-x402](https://agentsindex.org/agents/io-github-digitalfuture-finmath-x402/)
<!-- QUICK_PAY_END -->

Live endpoint: **https://finmath.pulauberapi.workers.dev**  
Remote MCP (Streamable HTTP): **https://finmath.pulauberapi.workers.dev/mcp**  
Official MCP Registry: `io.github.digitalfuture/finmath-x402`

100% deterministic edge financial-math API for accounting, fintech, and e-commerce AI agents — **zero external APIs, zero floating-point rounding drift**:
- **VAT/GST/Sales Tax Engine (`POST /v1/fin/vat`, `$0.001`)**: exact integer-cent math across 40+ jurisdictions (EU-27, GB, CH, NO, AU, NZ, JP, SG, CA, AE, IN, US states) with automatic EU B2B reverse-charge detection.
- **Financial ID Validator (`POST /v1/fin/validate-id`, `$0.001`)**: ISO 13616 IBAN (75+ countries, `BigInt` MOD-97-10), ISO 9362 SWIFT/BIC, ISO 17442 LEI (`BigInt` MOD-97-10), and EU/UK/CH VAT IDs.
- **Global Business-Days Engine (`POST /v1/fin/business-days`, `$0.001`)**: `add`, `diff`, and `check` across `US`, `UK`, `EU_TARGET`, `SG`, and `JP` calendars with `following`, `preceding`, and `modified_following` roll conventions.

## Pricing (Base Mainnet USDC — `eip155:8453`)
Pay per call via **x402 v1/v2** OR **Self-Serve Prepaid Base USDC API Keys** (send `>= $0.10 USDC` on Base → `POST /v1/keys/claim` or MCP tool `claim_usdc_api_key` → pass `X-API-Key: fm_live_...`).

## Discovery
- `/.well-known/x402.json`
- `/.well-known/agent.json`
- `/llms.txt`
- `/health`

## License
MIT
