import { ACCOUNT_SIZE, TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from "@solana/spl-token";
import { PublicKey, type Connection } from "@solana/web3.js";
import { formatAmount } from "../../src/chain/amount";
import { isIndexUnsupported } from "../../src/chain/errors";
import type { MintInfo } from "../../src/chain/mint";

export type HolderRow = {
  owner: string;
  amount: bigint;
  /** 占总供应量的百分比，最多两位小数 */
  percent: number;
  /** 该地址下这个 Mint 的 Token 账户数 */
  accounts: number;
};

export type Snapshot = {
  holders: HolderRow[];
  totalAccounts: number;
  /** 完整名单的 CSV 文本（地址,数量） */
  csv: string;
};

const percentOf = (amount: bigint, supply: bigint) =>
  supply > 0n ? Math.round((Number(amount) / Number(supply)) * 10000) / 100 : 0;

/** 按 owner 聚合该 Mint 的全部 Token 账户；大额 Mint 可能耗时较长 */
export const snapshotHolders = async (connection: Connection, mint: MintInfo): Promise<Snapshot> => {
  const accounts = await connection
    .getProgramAccounts(mint.program, {
      commitment: "confirmed",
      filters: [
        { memcmp: { offset: 0, bytes: mint.address.toBase58() } },
        ...(mint.isToken2022 ? [] : [{ dataSize: ACCOUNT_SIZE }]),
      ],
    })
    .catch((err: unknown) => {
      throw isIndexUnsupported(err) ? new Error("rpcUnsupported") : err;
    });

  const byOwner = new Map<string, { amount: bigint; accounts: number }>();
  for (const { account } of accounts) {
    if (account.data.length < 72) continue;
    const owner = new PublicKey(account.data.subarray(32, 64)).toBase58();
    const amount = account.data.readBigUInt64LE(64);
    const entry = byOwner.get(owner) ?? { amount: 0n, accounts: 0 };
    entry.amount += amount;
    entry.accounts += 1;
    byOwner.set(owner, entry);
  }

  const holders = [...byOwner.entries()]
    .map(([owner, entry]) => ({ owner, amount: entry.amount, accounts: entry.accounts, percent: percentOf(entry.amount, mint.supply) }))
    .filter((holder) => holder.amount > 0n)
    .sort((a, b) => (a.amount > b.amount ? -1 : a.amount < b.amount ? 1 : 0));

  return {
    holders,
    totalAccounts: accounts.length,
    csv: [
      "owner,amount",
      ...holders.map((h) => `${h.owner},${formatAmount(h.amount, mint.decimals)}`),
    ].join("\n"),
  };
};

export { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID };
