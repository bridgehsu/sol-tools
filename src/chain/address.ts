import { PublicKey } from "@solana/web3.js";

/** 严格解析 base58 地址：必须是 32 字节且与规范写法一致，否则返回 null */
export const parseAddress = (value: string): PublicKey | null => {
  const text = value.trim();
  if (!text) return null;
  try {
    const key = new PublicKey(text);
    return key.toBase58() === text ? key : null;
  } catch {
    return null;
  }
};

export const isValidAddress = (value: string) => parseAddress(value) !== null;
