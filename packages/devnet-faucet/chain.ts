import type { Connection, PublicKey } from "@solana/web3.js";

export type FaucetErrorCode = "rateLimited";

/** 业务错误：只带错误码，文案由页面按语言翻译 */
export class FaucetError extends Error {
  constructor(readonly code: FaucetErrorCode) {
    super(code);
    this.name = "FaucetError";
  }
}

const isRateLimited = (err: unknown) =>
  err instanceof Error && /429|too many requests|rate limit|airdrop limit|faucet has run dry/i.test(err.message);

/** 申请测试币并等待确认，返回交易签名 */
export const requestAirdrop = async (
  connection: Connection,
  recipient: PublicKey,
  lamports: number,
): Promise<string> => {
  try {
    const signature = await connection.requestAirdrop(recipient, lamports);
    const latest = await connection.getLatestBlockhash("confirmed");
    const { value } = await connection.confirmTransaction({ signature, ...latest }, "confirmed");
    if (value.err) throw new Error(`Airdrop failed: ${JSON.stringify(value.err)}`);
    return signature;
  } catch (err) {
    throw isRateLimited(err) ? new FaucetError("rateLimited") : err;
  }
};
