import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createBurnInstruction,
  createCloseAccountInstruction,
  createHarvestWithheldTokensToMintInstruction,
  getTransferFeeAmount,
  unpackAccount,
} from "@solana/spl-token";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";

export type TokenHolding = {
  account: PublicKey;
  program: PublicKey;
  mint: string;
  amount: bigint;
  decimals: number;
  lamports: number;
  hasWithheldAmount: boolean;
};

const PROGRAMS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];

export const listHoldings = async (
  connection: Connection,
  owner: PublicKey
): Promise<TokenHolding[]> => {
  const rows: TokenHolding[] = [];
  for (const program of PROGRAMS) {
    const parsed = await connection.getParsedTokenAccountsByOwner(owner, { programId: program });
    for (const item of parsed.value) {
      const info = item.account.data.parsed?.info;
      const amount = BigInt(info?.tokenAmount?.amount ?? "0");
      if (amount === 0n) continue;
      const raw = await connection.getAccountInfo(item.pubkey);
      let hasWithheldAmount = false;
      if (raw) {
        const unpacked = unpackAccount(item.pubkey, raw, program);
        const fee = getTransferFeeAmount(unpacked);
        hasWithheldAmount = Boolean(fee && fee.withheldAmount > 0n);
      }
      rows.push({
        account: item.pubkey,
        program,
        mint: String(info?.mint ?? ""),
        amount,
        decimals: Number(info?.tokenAmount?.decimals ?? 0),
        lamports: item.account.lamports,
        hasWithheldAmount,
      });
    }
  }
  return rows;
};

export const formatAmount = (amount: bigint, decimals: number): string => {
  const base = 10n ** BigInt(decimals);
  const whole = amount / base;
  const frac = amount % base;
  if (decimals === 0) return whole.toString();
  return `${whole}.${frac.toString().padStart(decimals, "0")}`.replace(/\.?0+$/, "");
};

const BATCH = 4;

export const buildBurnTransactions = (
  owner: PublicKey,
  holdings: TokenHolding[]
): Transaction[] => {
  const txs: Transaction[] = [];
  for (let i = 0; i < holdings.length; i += BATCH) {
    const slice = holdings.slice(i, i + BATCH);
    const tx = new Transaction();
    for (const row of slice) {
      if (row.hasWithheldAmount) {
        tx.add(
          createHarvestWithheldTokensToMintInstruction(
            new PublicKey(row.mint),
            [row.account],
            row.program
          )
        );
      }
      tx.add(
        createBurnInstruction(row.account, new PublicKey(row.mint), owner, row.amount, [], row.program),
        createCloseAccountInstruction(row.account, owner, owner, [], row.program)
      );
    }
    txs.push(tx);
  }
  return txs;
};
