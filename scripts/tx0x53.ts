import {
  concatHex, getAddress, keccak256, recoverAddress, toHex, toRlp, hexToBigInt,
  type Address, type Hex,
} from "viem";
import { sign } from "viem/accounts";

export const TX_TYPE = "0x53" as Hex;
export type AccessList = { address: Address; storageKeys: Hex[] }[];

export type SponsoredTxFields = {
  chainId: bigint;
  nonce: bigint;
  maxPriorityFeePerGas: bigint;
  maxFeePerGas: bigint;
  gasLimit: bigint;
  to: Address | null;
  value: bigint;
  data: Hex;
  accessList: AccessList;
  payer: Address;
  payerData: Hex;
};

export type SignedSponsoredTx = SponsoredTxFields & {
  sender: Address;
  yParity: 0 | 1;
  r: Hex;
  s: Hex;
  raw: Hex;
  hash: Hex;
};

const U64_MAX = (1n << 64n) - 1n;

function rlpInt(value: bigint): Hex {
  if (value < 0n) throw new Error("negative integer");
  if (value === 0n) return "0x";
  const hex = value.toString(16);
  return `0x${hex.length % 2 ? `0${hex}` : hex}`;
}

function accessList(list: AccessList): (Hex | Hex[])[] {
  return list.map(({ address, storageKeys }) => [address.toLowerCase() as Hex, storageKeys]);
}

function unsignedFields(f: SponsoredTxFields) {
  return [
    rlpInt(f.chainId), rlpInt(f.nonce), rlpInt(f.maxPriorityFeePerGas), rlpInt(f.maxFeePerGas),
    rlpInt(f.gasLimit), f.to ? f.to.toLowerCase() as Hex : "0x", rlpInt(f.value), f.data,
    accessList(f.accessList), f.payer.toLowerCase() as Hex, f.payerData,
  ];
}

export function senderDigest(f: SponsoredTxFields): Hex {
  for (const value of [f.chainId, f.nonce, f.maxPriorityFeePerGas, f.maxFeePerGas, f.gasLimit]) {
    if (value < 0n || value > U64_MAX) throw new Error("transaction field must fit uint64");
  }
  if (f.maxFeePerGas < f.maxPriorityFeePerGas) throw new Error("maxFeePerGas must be at least maxPriorityFeePerGas");
  return keccak256(concatHex([TX_TYPE, toRlp(unsignedFields(f) as never)]));
}

function serialize(f: SponsoredTxFields, yParity: 0 | 1, r: Hex, s: Hex): Hex {
  return concatHex([
    TX_TYPE,
    toRlp([...unsignedFields(f), rlpInt(BigInt(yParity)), rlpInt(hexToBigInt(r)), rlpInt(hexToBigInt(s))] as never),
  ]);
}

export async function signSponsoredTx(f: SponsoredTxFields, privateKey: Hex): Promise<SignedSponsoredTx> {
  if (!f.payer || getAddress(f.payer) === "0x0000000000000000000000000000000000000000") {
    throw new Error("payer must be a non-zero address");
  }
  const digest = senderDigest(f);
  const signature = await sign({ hash: digest, privateKey });
  const yParity = (signature.yParity ?? (signature.v === 28n ? 1 : 0)) as 0 | 1;
  const raw = serialize(f, yParity, signature.r, signature.s);
  const sender = await recoverAddress({ hash: digest, signature: { r: signature.r, s: signature.s, yParity } });
  return { ...f, sender, yParity, r: signature.r, s: signature.s, raw, hash: keccak256(raw) };
}
