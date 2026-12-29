import { createRevokeInstruction } from "@solana/spl-token";
import { Transaction, type Connection, type PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAMS } from "../../src/chain/mint";

export type Delegation = {
  account: PublicKey;
  program: PublicKey;
  mint: string;
  /** 被授权可以动用余额的地址 */
  delegate: string;
  /** 授权额度（最小单位） */
  allowance: bigint;
  /** 账户当前余额（最小单位） */
  balance: bigint;
  decimals: number;
};

/** 扫描钱包下仍有授权额度的 SPL / Token-2022 账户 */
export const listDelegations = async (connection: Connection, owner: PublicKey): Promise<Delegation[]> => {
  const rows: Delegation[] = [];
  for (const program of TOKEN_PROGRAMS) {
    const parsed = await connection.getParsedTokenAccountsByOwner(owner, { programId: program }, "confirmed");
    for (const item of parsed.value) {
      const info = item.account.data.parsed?.info;
      const allowance = BigInt(info?.delegatedAmount?.amount ?? "0");
      if (!info?.delegate || allowance === 0n) continue;
      rows.push({
        account: item.pubkey,
        program,
        mint: String(info.mint ?? ""),
        delegate: String(info.delegate),
        allowance,
        balance: BigInt(info.tokenAmount?.amount ?? "0"),
        decimals: Number(info.tokenAmount?.decimals ?? 0),
      });
    }
  }
  // 账户里还有余额的授权风险最高，排在前面
  return rows.sort((a, b) => Number(b.balance > 0n) - Number(a.balance > 0n));
};

const BATCH = 12;

export const buildRevokeTransactions = (owner: PublicKey, rows: Delegation[]): Transaction[] => {
  const txs: Transaction[] = [];
  for (let i = 0; i < rows.length; i += BATCH) {
    txs.push(
      new Transaction().add(
        ...rows.slice(i, i + BATCH).map((row) => createRevokeInstruction(row.account, owner, [], row.program)),
      ),
    );
  }
  return txs;
};
