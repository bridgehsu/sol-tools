import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
  getMint,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { PublicKey, SystemProgram, Transaction, type Connection } from "@solana/web3.js";

export type TransferAsset = "sol" | "token";

export type MintChoice = {
  mint: PublicKey;
  programId: PublicKey;
  decimals: number;
};

/** 识别 Mint 属于 SPL Token 还是 Token-2022，并读出小数位 */
export const loadMint = async (connection: Connection, mint: PublicKey): Promise<MintChoice> => {
  const info = await connection.getAccountInfo(mint);
  if (!info) throw new Error("Mint not found");
  const programId = info.owner.equals(TOKEN_2022_PROGRAM_ID)
    ? TOKEN_2022_PROGRAM_ID
    : info.owner.equals(TOKEN_PROGRAM_ID)
      ? TOKEN_PROGRAM_ID
      : null;
  if (!programId) throw new Error("Not a token mint");
  const parsed = await getMint(connection, mint, "confirmed", programId);
  return { mint, programId, decimals: parsed.decimals };
};

export const buildSolTransfer = (from: PublicKey, to: PublicKey, lamports: bigint) =>
  new Transaction().add(SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports }));

/** 确保收款方有 ATA，再按 Mint 小数位转账 */
export const buildTokenTransfer = (
  owner: PublicKey,
  to: PublicKey,
  mint: MintChoice,
  amount: bigint,
) => {
  const source = getAssociatedTokenAddressSync(mint.mint, owner, false, mint.programId);
  const dest = getAssociatedTokenAddressSync(mint.mint, to, false, mint.programId);
  return new Transaction().add(
    createAssociatedTokenAccountIdempotentInstruction(owner, dest, to, mint.mint, mint.programId),
    createTransferCheckedInstruction(source, mint.mint, dest, owner, amount, mint.decimals, [], mint.programId),
  );
};
