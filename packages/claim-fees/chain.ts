import {
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createWithdrawWithheldTokensFromAccountsInstruction,
  getAssociatedTokenAddress,
  getTransferFeeAmount,
  unpackAccount,
  unpackMint,
} from "@solana/spl-token";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";

export type FeeScan = {
  mint: PublicKey;
  decimals: number;
  accounts: PublicKey[];
  amount: bigint;
};

export type ClaimFeesErrorCode = "invalidMint" | "mintNotFound" | "notToken2022" | "rpcUnsupported";

/** 公共 RPC 通常不为 Token-2022 建二级索引，getProgramAccounts 会被拒绝 */
const isIndexUnsupported = (err: unknown) =>
  err instanceof Error && /secondary indexes|method unavailable|not supported/i.test(err.message);

/** 业务校验错误：只带错误码，文案由页面按语言翻译 */
export class ClaimFeesError extends Error {
  constructor(readonly code: ClaimFeesErrorCode) {
    super(code);
    this.name = "ClaimFeesError";
  }
}

export const scanWithheldFees = async (
  connection: Connection,
  mintAddress: string
): Promise<FeeScan> => {
  let mint: PublicKey;
  try {
    mint = new PublicKey(mintAddress);
  } catch {
    throw new ClaimFeesError("invalidMint");
  }
  const mintInfo = await connection.getAccountInfo(mint);
  if (!mintInfo) throw new ClaimFeesError("mintNotFound");
  if (!mintInfo.owner.equals(TOKEN_2022_PROGRAM_ID)) {
    throw new ClaimFeesError("notToken2022");
  }
  const unpackedMint = unpackMint(mint, mintInfo, TOKEN_2022_PROGRAM_ID);
  const accounts = await connection
    .getProgramAccounts(TOKEN_2022_PROGRAM_ID, {
      commitment: "confirmed",
      filters: [{ memcmp: { offset: 0, bytes: mintAddress } }],
    })
    .catch((err: unknown) => {
      throw isIndexUnsupported(err) ? new ClaimFeesError("rpcUnsupported") : err;
    });

  const hits: PublicKey[] = [];
  let amount = 0n;
  for (const item of accounts) {
    const unpacked = unpackAccount(item.pubkey, item.account, TOKEN_2022_PROGRAM_ID);
    const fee = getTransferFeeAmount(unpacked);
    if (fee && fee.withheldAmount > 0n) {
      hits.push(item.pubkey);
      amount += fee.withheldAmount;
    }
  }

  return { mint, decimals: unpackedMint.decimals, accounts: hits, amount };
};

export const formatTokenAmount = (amount: bigint, decimals: number): string => {
  const base = 10n ** BigInt(decimals);
  const whole = amount / base;
  const frac = amount % base;
  if (decimals === 0) return whole.toString();
  return `${whole}.${frac.toString().padStart(decimals, "0")}`.replace(/\.?0+$/, "");
};

const BATCH = 20;

export const buildClaimTransactions = async (
  connection: Connection,
  owner: PublicKey,
  scan: FeeScan
): Promise<Transaction[]> => {
  const dest = await getAssociatedTokenAddress(scan.mint, owner, false, TOKEN_2022_PROGRAM_ID);
  const txs: Transaction[] = [];
  const destInfo = await connection.getAccountInfo(dest);
  if (!destInfo) {
    txs.push(
      new Transaction().add(
        createAssociatedTokenAccountInstruction(
          owner,
          dest,
          owner,
          scan.mint,
          TOKEN_2022_PROGRAM_ID
        )
      )
    );
  }
  for (let i = 0; i < scan.accounts.length; i += BATCH) {
    const slice = scan.accounts.slice(i, i + BATCH);
    txs.push(
      new Transaction().add(
        createWithdrawWithheldTokensFromAccountsInstruction(
          scan.mint,
          dest,
          owner,
          [],
          slice,
          TOKEN_2022_PROGRAM_ID
        )
      )
    );
  }
  return txs;
};
