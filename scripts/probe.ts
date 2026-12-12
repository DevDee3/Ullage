// Ask the live sponsor what it does for each attack, using eth_call from the claimed sender.
// This is read-only evidence that the rules run on-chain. It is not a sponsored transaction.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BaseError, ContractFunctionRevertedError, encodeFunctionData, parseGwei, toFunctionSelector,
  type Address, type Hex,
} from "viem";
import { account, artifact, chain, expectChain, loadDeployment, publicClient, root } from "./lib";

type Ctx = {
  chainId: bigint; sender: Address; nonce: bigint; gasLimit: bigint; maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint; calls: { to: Address; value: bigint; data: Hex }[]; payerData: Hex;
};

async function main() {
  await expectChain();
  const d = loadDeployment();
  const { abi } = artifact("UllageSponsor", "UllageSponsor");
  const A = account("A").address, B = account("B").address;
  const stranger = "0x000000000000000000000000000000000000dEaD" as Address;
  const press = encodeFunctionData({ abi: artifact("Counter", "Counter").abi, functionName: "press" });
  const honest = (sender: Address): Ctx => ({
    chainId: BigInt(chain.id), sender, nonce: 0n, gasLimit: 100_000n, maxFeePerGas: parseGwei("5"),
    maxPriorityFeePerGas: parseGwei("1"), calls: [{ to: d.counter, value: 0n, data: press }], payerData: "0x",
  });

  const cases: { id: string; name: string; caller: Address; ctx: Ctx; expect: string }[] = [
    { id: "A1", name: "Activated sender, honest call", caller: A, ctx: honest(A), expect: "Paid" },
    { id: "A2", name: "Account that never activated", caller: stranger, ctx: honest(stranger), expect: "NotActivated" },
    { id: "A3", name: "Wrong place", caller: A, ctx: { ...honest(A), calls: [{ to: "0x00000000000000000000000000000000000000c0", value: 0n, data: press }] }, expect: "TargetNotAllowed" },
    { id: "A4", name: "Right place, wrong function", caller: A, ctx: { ...honest(A), calls: [{ to: d.counter, value: 0n, data: toFunctionSelector("count(address)") as Hex }] }, expect: "TargetNotAllowed" },
    { id: "A5", name: "Smuggle 1 wei", caller: A, ctx: { ...honest(A), calls: [{ to: d.counter, value: 1n, data: press }] }, expect: "ValueTooHigh" },
    { id: "A6", name: "Huge gas limit", caller: A, ctx: { ...honest(A), gasLimit: 5_000_000n }, expect: "GasLimitInvalid" },
    { id: "A7", name: "High gas price", caller: A, ctx: { ...honest(A), maxFeePerGas: parseGwei("500") }, expect: "GasPriceInvalid" },
    { id: "A8", name: "B calls for A (identity)", caller: B, ctx: honest(A), expect: "SenderMismatch" },
    { id: "A9", name: "Wrong chain", caller: A, ctx: { ...honest(A), chainId: 1n }, expect: "WrongChain" },
    { id: "B1", name: "Account B control, honest call", caller: B, ctx: honest(B), expect: "Paid" },
  ];

  const rows: string[] = [];
  let bad = 0;
  for (const c of cases) {
    let got = "Paid";
    try {
      await publicClient.simulateContract({ abi, address: d.sponsor, functionName: "willPay", args: [c.ctx], account: c.caller });
    } catch (e) {
      got = "unknown";
      if (e instanceof BaseError) {
        const r = e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
        const err = r?.data;
        if (err) got = err.errorName === "Refused" ? String((err.args as unknown[])[0]) : err.errorName;
      }
    }
    // Verdicts decode as numbers; map them.
    const names = ["Paid","Paused","NotActivated","TargetNotAllowed","ValueTooHigh","GasLimitInvalid","GasPriceInvalid","AllowanceExceeded","TankDry"];
    if (/^\d+$/.test(got)) got = names[Number(got)];
    const ok = got === c.expect;
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} ${c.id} ${c.name}: ${got}${ok ? "" : ` (expected ${c.expect})`}`);
    rows.push(`| ${c.id} | ${c.name} | ${c.expect} | ${got} | ${ok ? "yes" : "NO"} |`);
  }

  const md = [
    "# Probe results",
    "", `Sponsor: ${d.sponsor}`, `Chain: ${chain.id}`, `Time: ${new Date().toISOString()}`, "",
    "Read-only simulations (eth_call) from the claimed sender. Not sponsored transactions.", "",
    "| Case | Attack | Expected | Got | Match |", "|---|---|---|---|---|", ...rows, "",
  ].join("\n");
  writeFileSync(resolve(root, "evidence/probe.md"), md);
  console.log(`\nWrote evidence/probe.md  (${cases.length - bad}/${cases.length} as expected)`);
  if (bad) process.exit(1);
}


main().catch((e) => { console.error(e.shortMessage ?? e.message ?? e); process.exit(1); });
