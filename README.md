# Ullage

A gas sponsor you are invited to drain, built for Build Gasless on Pharos.

- `contracts/` rule core, attack tests, invariants (see its README)
- `scripts/` deploy, activate and probe scripts for Atlantic Testnet (see its README)
- `evidence/` filled in by the scripts after a real run
- `app/` Next.js depot app, currently a labelled simulation

## App
    cd app && npm install && npm run dev

| Route | Page |
| --- | --- |
| `/` | Yard: send trucks at the barrier |
| `/log` | Gate log for this visit |
| `/rules` | Rulebook: checks in order |
| `/evidence` | What is and is not proven |
| `/fit` | Using the rules in your own sponsor |

`lib/rules.ts` mirrors the contract. `npm run parity` regenerates `contracts/test/Parity.t.sol`; then run `forge test`.
`lib/art.ts` draws the depot, `lib/sim.ts` holds the trucks and rule text.

## Still to do
- Sponsored (0x53) sender: `scripts/send0x53.ts` is a stub until the field layout is confirmed from the Pharos Quickstart
- Real deployment and on-chain evidence (Boundary A, B, Account B control)
- Confirm who calls `willPay` (the sponsor currently requires the caller to be the sender; `setBindSender(false)` turns it off)
- Live reads in the app, wallet support (depends on whether 0x53 can be signed from mobile wallets), demo video
