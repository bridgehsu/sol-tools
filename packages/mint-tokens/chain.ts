import {
  createAssociatedTokenAccountIdempotentInstruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Transaction, type PublicKey } from "@solana/web3.js";
import { U64_MAX } from "../../src/chain/amount";
import type { MintInfo } from "../../src/chain/mint";

/** 还能增发的最大数量（最小单位）：总供应量不能超过 u64 */
export const mintableLeft = (mint: MintInfo) => U64_MAX - mint.supply;

/** 增发到接收方的关联 Token 账户，账户不存在时一并创建 */
export const buildMintToTx = (
  authority: PublicKey,
  mint: MintInfo,
  recipient: PublicKey,
  amount: bigint,
): Transaction => {
  const ata = getAssociatedTokenAddressSync(mint.address, recipient, true, mint.program);
  return new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(authority, ata, recipient, mint.address, mint.program),
    createMintToInstruction(mint.address, ata, authority, amount, [], mint.program),
  );
};
