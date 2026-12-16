// Shared helpers. Reads keys from ../.env and never prints them.
import { config } from "dotenv";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createPublicClient, createWalletClient, defineChain, http, type Abi, type Address, type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const here = dirname(fileURLToPath(import.meta.url));
export const root = resolve(here, "..");
config({ path: resolve(root, ".env") });

export const REGISTRY_DEFAULT: Address = "0x6971878D08a820dCd2ac83a879752788aDE4F6C5";
export const CHAIN_ID = Number(process.env.CHAIN_ID ?? 688689);
export const RPC_URL = process.env.RPC_URL || "https://atlantic.dplabs-internal.com/";
export const EXPLORER = "https://atlantic.pharosscan.xyz";

export const chain = defineChain({
  id: CHAIN_ID,
  name: "Pharos Atlantic Testnet",
  nativeCurrency: { name: "PHRS", symbol: "PHRS", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
});

export const publicClient = createPublicClient({ chain, transport: http(RPC_URL) });

export type Who = "A" | "B" | "C";

export function privateKey(who: Who): Hex {
  const key = process.env[`PRIVATE_KEY_${who}`];
  if (!key) throw new Error(`PRIVATE_KEY_${who} is missing from .env`);
  return (key.startsWith("0x") ? key : `0x${key}`) as Hex;
}

export function account(who: Who) {
  return privateKeyToAccount(privateKey(who));
}

export function wallet(who: Who) {
  return createWalletClient({ account: account(who), chain, transport: http(RPC_URL) });
}

export function artifact(file: string, name: string): { abi: Abi; bytecode: Hex } {
  const path = resolve(root, "contracts/out", `${file}.sol`, `${name}.json`);
  if (!existsSync(path)) throw new Error(`Missing ${path}. Run: cd contracts && forge build`);
  const json = JSON.parse(readFileSync(path, "utf8"));
  return { abi: json.abi as Abi, bytecode: json.bytecode.object as Hex };
}

export const registryAbi = [
  { type: "function", name: "lockFor", stateMutability: "payable", inputs: [{ name: "sponsor", type: "address" }], outputs: [] },
  { type: "function", name: "lockedBalanceOf", stateMutability: "view", inputs: [{ name: "sponsor", type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

const deploymentPath = resolve(root, "evidence/deployment.json");

export type Deployment = {
  chainId: number; registry: Address; sponsor: Address; counter: Address; owner: Address;
  txs: Record<string, Hex>; deployedAt: string;
};

export function saveDeployment(d: Deployment) {
  mkdirSync(dirname(deploymentPath), { recursive: true });
  writeFileSync(deploymentPath, JSON.stringify(d, null, 2) + "\n");
}

export function loadDeployment(): Deployment {
  if (!existsSync(deploymentPath)) throw new Error("No evidence/deployment.json yet. Run: npm run deploy");
  return JSON.parse(readFileSync(deploymentPath, "utf8"));
}

export function link(kind: "tx" | "address", value: string) {
  return `${EXPLORER}/${kind}/${value}`;
}

export async function expectChain() {
  const id = await publicClient.getChainId();
  if (id !== CHAIN_ID) throw new Error(`RPC is chain ${id}, expected ${CHAIN_ID}. Check RPC_URL.`);
}
