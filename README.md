# FinMath — Deterministic VAT/Tax, IBAN/SWIFT/LEI Validator & Business Days (`x402` + Remote MCP)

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
