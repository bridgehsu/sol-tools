import { VersionedTransaction } from "@solana/web3.js";
import { isValidAddress } from "../../src/chain/address";
import { decodeBase58, isBase58 } from "../../src/chain/base58";

export type FormatKind = "address" | "signature" | "transaction" | "unknown";

export type FormatResult = {
  kind: FormatKind;
  ok: boolean;
  detail: string;
};

const decodeBase64 = (text: string): Uint8Array | null => {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(text) || text.length % 4 !== 0) return null;
  try {
    const bin = atob(text);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
};

const txDetail = (bytes: Uint8Array): FormatResult | null => {
  try {
    const tx = VersionedTransaction.deserialize(bytes);
    const version = tx.version === "legacy" ? "legacy" : `v${tx.version}`;
    return {
      kind: "transaction",
      ok: true,
      detail: `${version}, ${tx.signatures.length} signature slots, ${tx.message.staticAccountKeys.length} accounts`,
    };
  } catch {
    return null;
  }
};

/** 判断一段文本是地址、签名还是序列化交易 */
export const checkFormat = (raw: string): FormatResult => {
  const text = raw.trim();
  if (!text) return { kind: "unknown", ok: false, detail: "" };
  if (isValidAddress(text)) return { kind: "address", ok: true, detail: "32-byte public key" };

  if (isBase58(text)) {
    try {
      const bytes = decodeBase58(text);
      if (bytes?.length === 64) return { kind: "signature", ok: true, detail: "64-byte signature" };
      const tx = bytes ? txDetail(bytes) : null;
      if (tx) return tx;
    } catch {
      /* fall through */
    }
  }

  const b64 = decodeBase64(text);
  if (b64) {
    const tx = txDetail(b64);
    if (tx) return tx;
  }

  return { kind: "unknown", ok: false, detail: "" };
};
