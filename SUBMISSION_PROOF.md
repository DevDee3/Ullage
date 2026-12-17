# On-chain proof status

Network: Pharos Atlantic Testnet, chain `688689`

## Deployment and activation

- Counter deployment: [0x58883dd2fd2a19b1b1e7df0b75838da1b3411cdd331eb1c3d3d772f417d9eb73](https://atlantic.pharosscan.xyz/tx/0x58883dd2fd2a19b1b1e7df0b75838da1b3411cdd331eb1c3d3d772f417d9eb73)
- UllageSponsor deployment: [0xc42f76575bf929a88f70c14537f9837d6838ff5180e3ab56d1c0ad849b45dd55](https://atlantic.pharosscan.xyz/tx/0xc42f76575bf929a88f70c14537f9837d6838ff5180e3ab56d1c0ad849b45dd55)
- Allowed `Counter.press()`: [0x143e3eb707a1f38646b4bd39bf753f6494cc4b4850f0c26e6a1f44ce630dbc2b](https://atlantic.pharosscan.xyz/tx/0x143e3eb707a1f38646b4bd39bf753f6494cc4b4850f0c26e6a1f44ce630dbc2b)
- Sponsor funding: [0xb9b89d6c9eb7832c27ff9a0a145988763a28f55216854080a4cc1a0f14f1bfd2](https://atlantic.pharosscan.xyz/tx/0xb9b89d6c9eb7832c27ff9a0a145988763a28f55216854080a4cc1a0f14f1bfd2)
- Sponsor: [0x453ade323252d7ec5f26c2c1cc8030444fc83b31](https://atlantic.pharosscan.xyz/address/0x453ade323252d7ec5f26c2c1cc8030444fc83b31)
- Account A activation: [0x18356a72cdf15c578a8ecb539ab1670ab10fa77a73de8ff395fcc57231e24436](https://atlantic.pharosscan.xyz/tx/0x18356a72cdf15c578a8ecb539ab1670ab10fa77a73de8ff395fcc57231e24436)
- Account B activation: [0xd469f625cc0c33df9ff9f3aba7b594f0b9883bf4d11efccd89ff239f50fa9ee1](https://atlantic.pharosscan.xyz/tx/0xd469f625cc0c33df9ff9f3aba7b594f0b9883bf4d11efccd89ff239f50fa9ee1)

## Live-send blocker

The registry read `maxGasPriceOf(0x453ade323252d7ec5f26c2c1cc8030444fc83b31)` at Atlantic block `34884405` returned `0 wei`.
The read used selector `0xf96f3820` against registry `0x6971878D08a820dCd2ac83a879752788aDE4F6C5`.

The sponsor contract allows up to 10 gwei, but the registry vault allows 0 gwei. Atlantic consequently rejects the type-`0x53` raw transaction during admission with `PARAM_VERIFY_ERROR: failed to parse raw tx`, before `willPay` runs.

## Submission requirement status

- Account B control transaction: **not available** because the registry vault gas-price cap is zero.
- Two boundary transaction hashes: **not available** for the same reason.
- The deployment and activation hashes above are real on-chain transactions, but they do not prove gas sponsorship.

This file must be updated with the Account B control hash and at least two boundary hashes after Pharos configures a nonzero vault gas-price cap for this sponsor.
