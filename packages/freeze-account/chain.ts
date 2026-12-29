import {
  ACCOUNT_SIZE,
  createFreezeAccountInstruction,
  createThawAccountInstruction,
  unpackAccount,
} from "@solana/spl-token";
import { Transaction, type Connection, type PublicKey } from "@solana/web3.js";
import type { MintInfo } from "../../src/chain/mint";

export type HolderAccount = {
  address: PublicKey;
  owner: PublicKey;
  amount: bigint;
  frozen: boolean;
};

export type FreezeErrorCode = "wrongMint";

/** 业务校验错误：只带错误码，文案由页面按语言翻译 */
export class FreezeError extends Error {
  constructor(readonly code: FreezeErrorCode) {
    super(code);
    this.name = "FreezeError";
  }
}

/**
 * target 可以是 Token 账户地址，也可以是持有者钱包地址：
 * 是该 Mint 的 Token 账户就直接返回它，否则列出该钱包名下这个 Mint 的全部 Token 账户。
 */
export const findHolderAccounts = async (
  connection: Connection,
  mint: MintInfo,
  target: PublicKey,
): Promise<HolderAccount[]> => {
  const info = await connection.getAccountInfo(target);
  if (info && info.owner.equals(mint.program) && info.data.length >= ACCOUNT_SIZE) {
    const account = unpackAccount(target, info, mint.program);
    if (!account.mint.equals(mint.address)) throw new FreezeError("wrongMint");
    return [{ address: target, owner: account.owner, amount: account.amount, frozen: account.isFrozen }];
  }
  const { value } = await connection.getTokenAccountsByOwner(target, { mint: mint.address }, "confirmed");
  return value.map((item) => {
    const account = unpackAccount(item.pubkey, item.account, mint.program);
    return { address: item.pubkey, owner: account.owner, amount: account.amount, frozen: account.isFrozen };
  });
};

export const buildFreezeTx = (
  authority: PublicKey,
  mint: MintInfo,
  account: PublicKey,
  freeze: boolean,
): Transaction =>
  new Transaction().add(
    freeze
      ? createFreezeAccountInstruction(account, mint.address, authority, [], mint.program)
      : createThawAccountInstruction(account, mint.address, authority, [], mint.program),
  );
