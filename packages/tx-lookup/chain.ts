import type { Connection } from "@solana/web3.js";
import { decodeBase58, isBase58 } from "../../src/chain/base58";

export type TxLookup = {
  signature: string;
  slot: number;
  blockTime: number | null;
  fee: number;
  err: string | null;
  signers: string[];
  logs: string[];
};

/** 交易签名是 64 字节的 base58 */
export const parseSignature = (value: string): string | null => {
  const text = value.trim();
  if (!isBase58(text)) return null;
  try {
    return decodeBase58(text)?.length === 64 ? text : null;
  } catch {
    return null;
  }
};

export const lookupTransaction = async (connection: Connection, signature: string): Promise<TxLookup | null> => {
  const tx = await connection.getTransaction(signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!tx) return null;
  const keys = tx.transaction.message.getAccountKeys();
  const signers: string[] = [];
  const count = tx.transaction.message.header.numRequiredSignatures;
  for (let i = 0; i < count; i++) {
    const key = keys.get(i);
    if (key) signers.push(key.toBase58());
  }
  return {
    signature,
    slot: tx.slot,
    blockTime: tx.blockTime ?? null,
    fee: tx.meta?.fee ?? 0,
    err: tx.meta?.err ? JSON.stringify(tx.meta.err) : null,
    signers,
    logs: tx.meta?.logMessages?.slice(0, 12) ?? [],
  };
};
