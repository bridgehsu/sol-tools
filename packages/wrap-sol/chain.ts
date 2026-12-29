import {
  NATIVE_MINT,
  createAssociatedTokenAccountIdempotentInstruction,
  createCloseAccountInstruction,
  createSyncNativeInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { SystemProgram, Transaction, type Connection, type PublicKey } from "@solana/web3.js";

export type Balances = {
  /** 钱包里的 SOL（lamports） */
  sol: bigint;
  /** 关联 wSOL 账户里的余额（lamports）；账户不存在时为 0 */
  wsol: bigint;
  hasWsolAccount: boolean;
};

/** 包装时至少留给钱包的 SOL，用于支付手续费和账户租金 */
export const FEE_RESERVE = 10_000_000n;

export const wsolAccountOf = (owner: PublicKey) => getAssociatedTokenAddressSync(NATIVE_MINT, owner, true);

export const fetchBalances = async (connection: Connection, owner: PublicKey): Promise<Balances> => {
  const account = wsolAccountOf(owner);
  const [sol, info] = await Promise.all([
    connection.getBalance(owner, "confirmed"),
    connection.getParsedAccountInfo(account, "confirmed"),
  ]);
  const data = info.value?.data;
  const amount = data && "parsed" in data ? data.parsed?.info?.tokenAmount?.amount : undefined;
  return { sol: BigInt(sol), wsol: BigInt(amount ?? "0"), hasWsolAccount: info.value !== null };
};

/** SOL → wSOL：转入关联 wSOL 账户（不存在则创建）并同步余额 */
export const buildWrapTx = (owner: PublicKey, lamports: bigint): Transaction => {
  const account = wsolAccountOf(owner);
  return new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(owner, account, owner, NATIVE_MINT),
    SystemProgram.transfer({ fromPubkey: owner, toPubkey: account, lamports }),
    createSyncNativeInstruction(account),
  );
};

/** wSOL → SOL：关闭关联 wSOL 账户，全部余额和租金以 SOL 退回钱包 */
export const buildUnwrapTx = (owner: PublicKey): Transaction => {
  const account = wsolAccountOf(owner);
  return new Transaction().add(createCloseAccountInstruction(account, owner, owner));
};
