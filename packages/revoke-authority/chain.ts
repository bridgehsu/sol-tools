import { AuthorityType, createSetAuthorityInstruction } from "@solana/spl-token";
import { Transaction, type PublicKey } from "@solana/web3.js";
import type { MintInfo } from "../../src/chain/mint";

export type AuthorityKind = "mint" | "freeze";

export const AUTHORITY_KINDS: AuthorityKind[] = ["mint", "freeze"];

const AUTHORITY_TYPE: Record<AuthorityKind, AuthorityType> = {
  mint: AuthorityType.MintTokens,
  freeze: AuthorityType.FreezeAccount,
};

export const authorityOf = (mint: MintInfo, kind: AuthorityKind) =>
  kind === "mint" ? mint.mintAuthority : mint.freezeAuthority;

/** 把所选权限转交给 next；next 为 null 表示永久放弃 */
export const buildSetAuthorityTx = (
  owner: PublicKey,
  mint: MintInfo,
  kinds: AuthorityKind[],
  next: PublicKey | null,
): Transaction =>
  new Transaction().add(
    ...kinds.map((kind) =>
      createSetAuthorityInstruction(mint.address, owner, AUTHORITY_TYPE[kind], next, [], mint.program),
    ),
  );
