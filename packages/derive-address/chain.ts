import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import { isValidAddress, parseAddress } from "../../src/chain/address";
import type { MintInfo } from "../../src/chain/mint";

export type DeriveErrorCode = "invalidOwner";

/** 业务错误：只带错误码，文案由页面按语言翻译 */
export class DeriveError extends Error {
  constructor(readonly code: DeriveErrorCode) {
    super(code);
    this.name = "DeriveError";
  }
}

/** ATA：owner + mint → 关联 Token 账户地址（程序由 MintInfo 判定） */
export const deriveAtaFromMint = (mint: MintInfo, ownerText: string): string => {
  const owner = parseAddress(ownerText);
  if (!owner) throw new DeriveError("invalidOwner");
  return getAssociatedTokenAddressSync(mint.address, owner, true, mint.program).toBase58();
};

export type SeedRow = { seed: string; isPubkey: boolean };

export type PdaResult = { address: string; bump: number };

/** 解析 PDA 种子输入：每行一个 seed，43 位 base58 自动当公钥，其余按 UTF-8 */
export const parseSeeds = (text: string): SeedRow[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((seed) => ({ seed, isPubkey: isValidAddress(seed) }));

/** 用给定程序推导 PDA；无效种子或找不到 bump 返回 null */
export const derivePda = (programIdText: string, seeds: SeedRow[]): PdaResult | null => {
  const program = parseAddress(programIdText);
  if (!program || seeds.length === 0) return null;
  try {
    const parts = seeds.map((row) => (row.isPubkey ? new PublicKey(row.seed).toBuffer() : new TextEncoder().encode(row.seed)));
    const [address, bump] = PublicKey.findProgramAddressSync(parts, program);
    return { address: address.toBase58(), bump };
  } catch {
    return null;
  }
};

export const findProgramAddress = (programIdText: string, seeds: SeedRow[]) => {
  const program = parseAddress(programIdText);
  if (!program) return null;
  try {
    const parts = seeds.map((row) => (row.isPubkey ? new PublicKey(row.seed).toBuffer() : new TextEncoder().encode(row.seed)));
    const [address, bump] = PublicKey.findProgramAddressSync(parts, program);
    return { address: address.toBase58(), bump };
  } catch {
    return null;
  }
};
