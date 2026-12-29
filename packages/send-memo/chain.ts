import { Transaction, TransactionInstruction, type PublicKey } from "@solana/web3.js";
import { MEMO_PROGRAM_ID } from "../../src/chain/memo-program";
export { MEMO_PROGRAM_ID };

/** 单笔交易能容纳的 Memo 上限（UTF-8 字节） */
export const MAX_MEMO_BYTES = 566;

export const memoBytes = (memo: string) => new TextEncoder().encode(memo);

/** 写入一条由 owner 签名的 Memo：链上可证明「该钱包在这个时间写下了这段内容」 */
export const buildMemoTx = (owner: PublicKey, memo: string): Transaction =>
  new Transaction().add(
    new TransactionInstruction({
      programId: MEMO_PROGRAM_ID,
      keys: [{ pubkey: owner, isSigner: true, isWritable: false }],
      data: Buffer.from(memoBytes(memo)),
    }),
  );

const toHex = (bytes: Uint8Array) => [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");

/** 文件的 SHA-256 指纹，在浏览器本地计算，文件不会上传 */
export const sha256Hex = async (file: Blob): Promise<string> =>
  toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())));

/** 文件存证写入链上的 Memo 内容 */
export const fingerprintMemo = (hash: string) => `sha256:${hash}`;
