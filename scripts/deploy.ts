// Deploy Counter and UllageSponsor, allow Counter.press, fund the sponsor through the registry.
import { parseEther, parseGwei, toFunctionSelector, formatEther, type Address, type Hex } from "viem";
import {
  account, artifact, chain, expectChain, link, publicClient, registryAbi, REGISTRY_DEFAULT,
  saveDeployment, wallet, type Who,
} from "./lib";

const ownerKey = (process.env.OWNER ?? "C") as Who;
const registry = (process.env.REGISTRY || REGISTRY_DEFAULT) as Address;
const fundPhrs = process.env.FUND_PHRS ?? "20"; // the registry reports a 20 PHRS minimum water level

async function main() {
  await expectChain();
  const w = wallet(ownerKey);
  const owner = account(ownerKey).address;
  const balance = await publicClient.getBalance({ address: owner });
  console.log(`Owner ${ownerKey} ${owner} holds ${formatEther(balance)} PHRS on chain ${chain.id}`);
  if (balance < parseEther(fundPhrs)) {
    throw new Error(`Owner needs at least ${fundPhrs} PHRS plus gas to fund the sponsor. Use OWNER=A|B|C or lower FUND_PHRS.`);
  }

  const txs: Record<string, Hex> = {};
  const send = async (label: string, hash: Hex) => {
    const r = await publicClient.waitForTransactionReceipt({ hash });
    if (r.status !== "success") throw new Error(`${label} reverted: ${link("tx", hash)}`);
    txs[label] = hash;
    console.log(`  ${label}: ${link("tx", hash)}`);
    return r;
  };

  const counter = artifact("Counter", "Counter");
  const sponsor = artifact("UllageSponsor", "UllageSponsor");

  console.log("Deploying Counter");
  const c = await send("deployCounter", await w.deployContract({ abi: counter.abi, bytecode: counter.bytecode }));

  console.log("Deploying UllageSponsor");
  const limits = {
    maxGasLimit: 200_000n,
    maxGasPrice: parseGwei("10"),
    maxValue: 0n,
    userAllowance: parseEther("0.003"),  // 3 calls at the worst-case price
    tankCapacity: parseEther("0.01"),    // 10 calls
  };
  const s = await send("deploySponsor", await w.deployContract({
    abi: sponsor.abi, bytecode: sponsor.bytecode, args: [owner, limits, registry],
  }));

  const counterAddr = c.contractAddress as Address;
  const sponsorAddr = s.contractAddress as Address;

  console.log("Allowing Counter.press()");
  await send("allowPress", await w.writeContract({
    abi: sponsor.abi, address: sponsorAddr, functionName: "setAllowed",
    args: [counterAddr, toFunctionSelector("press()"), true],
  }));

  console.log(`Funding the sponsor with ${fundPhrs} PHRS through the registry`);
  await send("lockFor", await w.writeContract({
    abi: registryAbi, address: registry, functionName: "lockFor", args: [sponsorAddr], value: parseEther(fundPhrs),
  }));
  const locked = await publicClient.readContract({ abi: registryAbi, address: registry, functionName: "lockedBalanceOf", args: [sponsorAddr] });
  console.log(`  registry now locks ${formatEther(locked)} PHRS for the sponsor`);

  saveDeployment({
    chainId: chain.id, registry, sponsor: sponsorAddr, counter: counterAddr, owner,
    txs, deployedAt: new Date().toISOString(),
  });
  console.log(`\nSponsor ${link("address", sponsorAddr)}\nSaved evidence/deployment.json`);
}

main().catch((e) => { console.error(e.shortMessage ?? e.message ?? e); process.exit(1); });
