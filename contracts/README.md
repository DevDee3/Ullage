# Ullage — contracts

A gas sponsor you are invited to drain (Pharos Atlantic Testnet).

## Status
Done: the rule core (`src/TankRules.sol`), the Pharos adapter (`src/UllageSponsor.sol`, interface in
`src/interfaces/ISponsor.sol`), the demo destination (`src/examples/Counter.sol`), attack tests, invariants.

Interface types are confirmed by hashing: they produce the published `willPay` selector `0x1e0cf379`.
The `bool` return type is taken from public write-ups, not an official source.

**Unconfirmed:**
- Who calls `willPay`. The sponsor requires the caller to be the sender (`bindSender`, on by default);
  the owner can turn it off with `setBindSender(false)` if live tests show otherwise.
- The exact registry funding and activation flow (`lockFor` is from public write-ups).

`TankRules` is abstract. `test/TankHarness.sol` and `test/MockRegistry.sol` are test-only.

## Rules, in order
Paused, NotActivated, TargetNotAllowed, ValueTooHigh, GasLimitInvalid, GasPriceInvalid,
AllowanceExceeded, TankDry. Costs are reserved at worst case and not refunded.
Allowance and capacity are lifetime totals.

## Setup
    git clone https://github.com/foundry-rs/forge-std lib/forge-std
    git -C lib/forge-std checkout be22078ddb39abd06051476c951b0886103d7bb0
    git clone --branch v5.1.0 https://github.com/OpenZeppelin/openzeppelin-contracts lib/openzeppelin-contracts

## Checks
    forge test
    forge coverage --no-match-coverage test
    solhint 'src/**/*.sol'
    slither . --filter-paths "lib|test"

Slither reports `_draw` and `_activate` as dead code until the adapter calls them.
