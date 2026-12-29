import { Keypair } from "@solana/web3.js";
import { isBase58 } from "../../src/chain/base58";

export const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** 校验 vanity 输入：只允许 base58 字符；返回规范化（去空格）后的模式或 null */
export const normalizePattern = (value: string): string | null => {
  const text = value.trim();
  if (text === "") return "";
  return isBase58(text) ? text : null;
};

/** 估算需要的平均尝试次数：58^n（n 为模式长度） */
export const estimateAttempts = (length: number) => 58 ** length;

export type VanityMatch = {
  address: string;
  /** bs58 编码的 64 字节密钥对（secretKey || publicKey） */
  secretKey: string;
};

const encodeSecretKey = (bytes: Uint8Array) => {
  // bs58 编码 64 字节：复用 base58 编码器
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (const byte of bytes.subarray(zeros)) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((d) => BASE58[d]).join("");
};

export { encodeSecretKey };

/**
 * 在浏览器主线程分批生成密钥对，匹配 prefix/suffix（区分大小写）。
 * 每批 CHUNK 次后让出主线程；stop() 可随时取消。
 */
export const searchVanity = async (opts: {
  prefix: string;
  suffix: string;
  caseSensitive: boolean;
  onProgress: (attempts: number) => void;
  isCancelled: () => boolean;
}): Promise<VanityMatch | null> => {
  const { prefix, suffix, caseSensitive, onProgress, isCancelled } = opts;
  const wantPrefix = caseSensitive ? prefix : prefix.toLowerCase();
  const wantSuffix = caseSensitive ? suffix : suffix.toLowerCase();
  let attempts = 0;
  const CHUNK = 2000;
  while (!isCancelled()) {
    for (let i = 0; i < CHUNK; i++) {
      const pair = Keypair.generate();
      const address = pair.publicKey.toBase58();
      attempts++;
      const cmp = caseSensitive ? address : address.toLowerCase();
      if (cmp.startsWith(wantPrefix) && cmp.endsWith(wantSuffix)) {
        onProgress(attempts);
        return { address, secretKey: encodeSecretKey(pair.secretKey) };
      }
    }
    onProgress(attempts);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return null;
};
