import { ed25519 } from "@noble/curves/ed25519";
import { parseAddress } from "../../src/chain/address";
import { decodeBase58, encodeBase58 } from "../../src/chain/base58";

/** 可分享的签名凭证：任何人拿到这三项即可离线验证 */
export type SignedMessage = {
  address: string;
  message: string;
  /** base58 编码的 64 字节 ed25519 签名 */
  signature: string;
};

const SIGNATURE_BYTES = 64;

export const toSignedMessage = (address: string, message: string, signature: Uint8Array): SignedMessage => ({
  address,
  message,
  signature: encodeBase58(signature),
});

export const toProofJson = (signed: SignedMessage) => JSON.stringify(signed, null, 2);

/** 解析粘贴进来的凭证 JSON；格式不符返回 null */
export const parseProofJson = (text: string): SignedMessage | null => {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) return null;
    const { address, message, signature } = value as Record<string, unknown>;
    return typeof address === "string" && typeof message === "string" && typeof signature === "string"
      ? { address, message, signature }
      : null;
  } catch {
    return null;
  }
};

export type VerifyResult = "valid" | "invalid" | "badAddress" | "badSignature";

/** 校验「该地址确实签过这段原文」；原文需逐字一致（含空格与换行） */
export const verifySignedMessage = (signed: SignedMessage): VerifyResult => {
  const address = parseAddress(signed.address);
  if (!address) return "badAddress";
  const signature = decodeBase58(signed.signature.trim());
  if (!signature || signature.length !== SIGNATURE_BYTES) return "badSignature";
  try {
    return ed25519.verify(signature, new TextEncoder().encode(signed.message), address.toBytes())
      ? "valid"
      : "invalid";
  } catch {
    return "invalid";
  }
};
