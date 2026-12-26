import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createCloseAccountInstruction,
  createHarvestWithheldTokensToMintInstruction,
  getTransferFeeAmount,
  unpackAccount,
} from "@solana/spl-token";
import {
  Connection,
  PublicKey,
  Transaction,
  type TransactionInstruction,
} from "@solana/web3.js";

export type EmptyAccount = {
  account: PublicKey;
  program: PublicKey;
  mint: string;
  lamports: number;
  hasWithheldAmount: boolean;
};

const PROGRAMS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];

export const listEmptyAccounts = async (
  connection: Connection,
  owner: PublicKey
): Promise<EmptyAccount[]> => {
  const rows: EmptyAccount[] = [];
  for (const program of PROGRAMS) {
    const accounts = (
      await connection.getTokenAccountsByOwner(owner, { programId: program }, "confirmed")
    ).value;
    for (const item of accounts) {
      const amount = item.account.data.readBigUInt64LE(64);
      if (amount !== 0n) continue;
      const unpacked = unpackAccount(item.pubkey, item.account, program);
      const fee = getTransferFeeAmount(unpacked);
      rows.push({
        account: item.pubkey,
        program,
        mint: new PublicKey(item.account.data.slice(0, 32)).toBase58(),
        lamports: item.account.lamports,
        hasWithheldAmount: Boolean(fee && fee.withheldAmount > 0n),
      });
    }
  }
  return rows;
};

const BATCH = 8;

export const buildCloseTransactions = (
  owner: PublicKey,
  accounts: EmptyAccount[]
): Transaction[] => {
  const txs: Transaction[] = [];
  for (let i = 0; i < accounts.length; i += BATCH) {
    const slice = accounts.slice(i, i + BATCH);
    const tx = new Transaction();
    for (const row of slice) {
      const ixs: TransactionInstruction[] = [];
      if (row.hasWithheldAmount) {
        ixs.push(
          createHarvestWithheldTokensToMintInstruction(
            new PublicKey(row.mint),
            [row.account],
            row.program
          )
        );
      }
      ixs.push(
        createCloseAccountInstruction(row.account, owner, owner, [], row.program)
      );
      tx.add(...ixs);
    }
    txs.push(tx);
  }
  return txs;
};

export const lamportsToSol = (lamports: number): string =>
  (lamports / 1_000_000_000).toFixed(6);
