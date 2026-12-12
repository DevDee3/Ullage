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
| 4 | `npm run send` | Sends real sponsored (type 0x53) transactions. **Not implemented yet.** |

## What is not done

`send0x53.ts` is a stub. The 14-field layout of the 0x53 transaction and its signing preimage are not in any
official source I could read, and a wrong guess fails silently. Fill it in from the Pharos Quickstart, then
record hashes in `../evidence/sponsored.md`. Boundary A and B evidence and the Account B control need those
real transactions; the probe only shows the rules run on-chain.

## Unconfirmed

- The funding call is `lockFor(address)` on the registry, taken from public write-ups. If it differs, edit `registryAbi` in `lib.ts`.
- If the first sponsored test is refused with `SenderMismatch`, the node does not call `willPay` from the sender. Call `setBindSender(false)` on the sponsor.
- The registry may also need `setVaultMaxGasPrice`; check the Quickstart.
