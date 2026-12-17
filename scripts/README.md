# Scripts

Run these on your own machine. They talk to Pharos Atlantic Testnet and read keys from `../.env`.
Keys are never printed or written to any output file.

## Setup

```bash
cp ../.env.example ../.env     # then fill in the three accounts and RPC_URL
cd ../contracts && forge build && cd ../scripts
npm install
```

Use a dedicated RPC (Alchemy or ZAN) in `RPC_URL`; the public one is rate limited.

## Order

| Step | Command | What it does |
|---|---|---|
| 1 | `npm run deploy` | Deploys Counter and UllageSponsor, allows `Counter.press()`, funds the sponsor through the SponsorRegistry (`FUND_PHRS`, default 20). Owner is account C unless `OWNER=A` or `B`. Writes `../evidence/deployment.json`. |
| 2 | `npm run activate` | Accounts A and B each call `activate()` once, paying their own gas. |
| 3 | `npm run probe` | Simulates ten attacks from the claimed sender and writes `../evidence/probe.md`. Read-only. |
| 4 | `npm run send` | Preflights and sends a real sponsored (type 0x53) `Counter.press()` transaction from account A (or `SENDER=B`). |

## What is not done

`send0x53.ts` now implements the 14-field transaction: the sender signs
`keccak256(0x53 || rlp(first 11 fields))`, and the raw transaction is broadcast with the sponsor as `payer`.
It runs the sponsor's `inspect` preflight first and records the transaction hash in `../evidence/sponsored.md`.
The probe remains read-only and is useful for refusals; it is not a replacement for a successful sponsored send.

## Unconfirmed

- The funding call is `lockFor(address)` on the registry and must be confirmed against the deployed registry before funding a new sponsor.
- If a live send is refused because the registry vault gas-price cap is zero or too low, the registry must be configured by the platform before a custom payer can be used.
- The sender must be activated first, and the sponsor's `maxGasPrice` must cover the current `GAS_PRICE_GWEI` (or the value supplied in `.env`).
- On the current Atlantic deployment, `maxGasPriceOf(sponsor)` returned `0`; a registry/operator change is required before a newly funded custom sponsor can accept live type-`0x53` transactions.

## Sending

```bash
npm install
npm run check-encoding
npm run send                 # account A
SENDER=B npm run send       # account B
```

Optional `.env` overrides are `GAS_LIMIT`, `GAS_PRICE_GWEI`, and `PRIORITY_GWEI`.
The command reads `PRIVATE_KEY_A` or `PRIVATE_KEY_B`, signs only in memory, and never writes keys to evidence.
