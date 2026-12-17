import { config } from "dotenv";
import { encodeFunctionData, formatGwei, parseGwei, type Hex } from "viem";
import { account, artifact, chain, expectChain, link, loadDeployment, privateKey, publicClient } from "./lib";
import { signSponsoredTx, type SponsoredTxFields } from "./tx0x53";

config();

const senderWho = (process.env.SENDER ?? "A") as "A" | "B";
const counterAbi = artifact("Counter", "Counter").abi;
const sponsorAbi = artifact("UllageSponsor", "UllageSponsor").abi;
const sender = account(senderWho);

async function main() {
  await expectChain();
  const deployment = loadDeployment();
  if (deployment.chainId !== chain.id) throw new Error(`Deployment is for chain ${deployment.chainId}, not ${chain.id}`);

  const data = encodeFunctionData({ abi: counterAbi, functionName: "press" });
  const latestBlock = await publicClient.getBlock({ blockTag: "latest" });
  const gasPrice = process.env.GAS_PRICE_GWEI
    ? parseGwei(process.env.GAS_PRICE_GWEI)
    : (latestBlock.baseFeePerGas ?? await publicClient.getGasPrice());
  const priority = process.env.PRIORITY_GWEI ? parseGwei(process.env.PRIORITY_GWEI) : 0n;
  const maxPriorityFeePerGas = priority > gasPrice ? gasPrice : priority;
  const estimated = await publicClient.estimateGas({ account: sender.address, to: deployment.counter, data });
  const gasLimit = process.env.GAS_LIMIT ? BigInt(process.env.GAS_LIMIT) : estimated * 12n / 10n + 10_000n;
  const nonce = BigInt(await publicClient.getTransactionCount({ address: sender.address, blockTag: "pending" }));
  const fields: SponsoredTxFields = {
    chainId: BigInt(chain.id), nonce, maxPriorityFeePerGas, maxFeePerGas: gasPrice,
    gasLimit, to: deployment.counter, value: 0n, data, accessList: [], payer: deployment.sponsor, payerData: "0x",
  };

  const request = {
    sender: sender.address, target: deployment.counter, selector: data.slice(0, 10) as Hex,
    value: 0n, gasLimit, gasPrice,
  };
  const inspection = await publicClient.readContract({
    abi: sponsorAbi, address: deployment.sponsor, functionName: "inspect", args: [request],
  }) as readonly [number | bigint, bigint];
  if (Number(inspection[0]) !== 0) {
    throw new Error(`Sponsor preflight refused request with verdict ${inspection[0]} (cost ${inspection[1]} wei)`);
  }

  const signed = await signSponsoredTx(fields, privateKey(senderWho)); // private key remains local
  if (signed.sender.toLowerCase() !== sender.address.toLowerCase()) throw new Error("sender signature recovery mismatch");
  if (process.env.PRINT_RAW === "1") console.log(`Raw: ${signed.raw}`);
  if (process.env.NO_BROADCAST === "1") return;
  console.log(`Sender ${senderWho}: ${sender.address}`);
  console.log(`Payer: ${deployment.sponsor}`);
  console.log(`Gas: ${gasLimit} at ${formatGwei(gasPrice)} gwei; nonce ${nonce}`);
  console.log(`Broadcasting ${signed.raw.slice(0, 18)}... (${signed.raw.length / 2 - 1} bytes)`);
  const hash = await publicClient.sendRawTransaction({ serialized: signed.raw });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Sponsored transaction reverted: ${link("tx", hash)}`);

  const evidence = [
    `# Sponsored transaction`, ``, `- Time: ${new Date().toISOString()}`, `- Chain: ${chain.id}`,
    `- Sender: ${sender.address}`, `- Payer: ${deployment.sponsor}`, `- Target: ${deployment.counter}`,
    `- Nonce: ${nonce}`, `- Gas limit: ${gasLimit}`, `- Max fee: ${gasPrice} wei`,
    `- Hash: ${link("tx", hash)}`, `- Status: ${receipt.status}`, `- Block: ${receipt.blockNumber}`, ``,
    `The transaction was signed locally as type 0x53 after an on-chain sponsor preflight.`, ``,
  ].join("\n");
  const { appendFileSync, mkdirSync } = await import("node:fs");
  const { resolve } = await import("node:path");
  mkdirSync(resolve(process.cwd(), "../evidence"), { recursive: true });
  appendFileSync(resolve(process.cwd(), "../evidence/sponsored.md"), `${evidence}\n`);
  console.log(`Included: ${link("tx", hash)}`);
  console.log(`Wrote evidence/sponsored.md (sender paid 0 gas if the Pharos receipt shows the sponsor payer).`);
}

main().catch((error) => {
  console.error(error.shortMessage ?? error.message ?? error);
  if (error.details) console.error(`RPC details: ${error.details}`);
  if (error.cause?.details) console.error(`RPC cause: ${error.cause.details}`);
  process.exit(1);
});
