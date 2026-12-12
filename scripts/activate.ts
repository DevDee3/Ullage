// Activate accounts A and B on the sponsor. Each pays its own gas once; after that, gasless.
import { link, loadDeployment, publicClient, wallet, artifact, expectChain, type Who } from "./lib";

async function main() {
  await expectChain();
  const d = loadDeployment();
  const { abi } = artifact("UllageSponsor", "UllageSponsor");
  for (const who of ["A", "B"] as Who[]) {
    const w = wallet(who);
    const me = w.account.address;
    const already = await publicClient.readContract({ abi, address: d.sponsor, functionName: "activated", args: [me] });
    if (already) { console.log(`${who} ${me} is already activated`); continue; }
    const hash = await w.writeContract({ abi, address: d.sponsor, functionName: "activate" });
    const r = await publicClient.waitForTransactionReceipt({ hash });
    if (r.status !== "success") throw new Error(`activate for ${who} reverted: ${link("tx", hash)}`);
    console.log(`${who} activated: ${link("tx", hash)}`);
    d.txs[`activate${who}`] = hash;
  }
  const { saveDeployment } = await import("./lib");
  saveDeployment(d);
}

main().catch((e) => { console.error(e.shortMessage ?? e.message ?? e); process.exit(1); });
