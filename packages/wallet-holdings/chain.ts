import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import type { Connection, PublicKey } from "@solana/web3.js";

export type Holding = {
  mint: string;
  amount: string;
  decimals: number;
  program: "spl" | "token-2022";
};

export type Holdings = {
  lamports: number;
  tokens: Holding[];
};

const readTokens = async (connection: Connection, owner: PublicKey, programId: typeof TOKEN_PROGRAM_ID, program: Holding["program"]) => {
  const parsed = await connection.getParsedTokenAccountsByOwner(owner, { programId }, "confirmed");
  const rows: Holding[] = [];
  for (const item of parsed.value) {
    const info = item.account.data.parsed?.info as
      | { mint?: string; tokenAmount?: { uiAmountString?: string; decimals?: number; amount?: string } }
      | undefined;
    if (!info?.mint || !info.tokenAmount) continue;
    if (info.tokenAmount.amount === "0") continue;
    rows.push({
      mint: info.mint,
      amount: info.tokenAmount.uiAmountString ?? "0",
      decimals: info.tokenAmount.decimals ?? 0,
      program,
    });
  }
  return rows;
};

export const fetchHoldings = async (connection: Connection, owner: PublicKey): Promise<Holdings> => {
  const [lamports, spl, token2022] = await Promise.all([
    connection.getBalance(owner),
    readTokens(connection, owner, TOKEN_PROGRAM_ID, "spl"),
    readTokens(connection, owner, TOKEN_2022_PROGRAM_ID, "token-2022"),
  ]);
  return { lamports, tokens: [...spl, ...token2022] };
};
