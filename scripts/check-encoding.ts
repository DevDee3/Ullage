import { privateKeyToAccount } from "viem/accounts";
import { signSponsoredTx } from "./tx0x53";

const key = "0x0123456789012345678901234567890123456789012345678901234567890123" as `0x${string}`;
const sender = privateKeyToAccount(key).address;
const signed = await signSponsoredTx({
  chainId: 688689n, nonce: 0n, maxPriorityFeePerGas: 1_000_000_000n, maxFeePerGas: 2_000_000_000n,
  gasLimit: 100_000n, to: "0x0000000000000000000000000000000000000001", value: 0n,
  data: "0x12345678", accessList: [], payer: "0x0000000000000000000000000000000000000002", payerData: "0x",
}, key);
if (signed.sender.toLowerCase() !== sender.toLowerCase() || signed.raw.slice(0, 4) !== "0x53") throw new Error("0x53 encoding check failed");
console.log(`0x53 encoding check passed: ${signed.hash}`);
