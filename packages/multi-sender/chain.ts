import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { PublicKey, SystemProgram, Transaction, type Connection } from "@solana/web3.js";
import { parseAddress } from "../../src/chain/address";
import { parseAmount } from "../../src/chain/amount";
import type { MintInfo } from "../../src/chain/mint";

export type Recipient = {
  /** 在输入文本中的行号（从 1 开始） */
  line: number;
  address: string;
  amount: bigint;
};

export type ParseIssueCode = "format" | "address" | "amount";

export type ParseIssue = { line: number; code: ParseIssueCode };

export type ParsedRecipients = {
  rows: Recipient[];
  issues: ParseIssue[];
  /** 重复出现的地址数量（仍会逐行发送） */
  duplicates: number;
  total: bigint;
};

/**
 * 逐行解析「地址 数量」，分隔符可以是逗号、分号、空格或 Tab；
 * 只写地址的行使用 defaultAmount。空行忽略，问题行记入 issues。
 */
export const parseRecipients = (text: string, decimals: number, defaultAmount: string): ParsedRecipients => {
  const rows: Recipient[] = [];
  const issues: ParseIssue[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  let total = 0n;
  const fallback = defaultAmount.trim() === "" ? null : parseAmount(defaultAmount, decimals);

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    const parts = raw.trim().split(/[\s,;]+/).filter(Boolean);
    if (parts.length === 0) return;
    if (parts.length > 2) return void issues.push({ line, code: "format" });
    const address = parseAddress(parts[0]);
    if (!address) return void issues.push({ line, code: "address" });
    const amount = parts.length === 2 ? parseAmount(parts[1], decimals) : fallback;
    if (amount === null) return void issues.push({ line, code: "amount" });
    const key = address.toBase58();
    if (seen.has(key)) duplicates++;
    seen.add(key);
    total += amount;
    rows.push({ line, address: key, amount });
  });

  return { rows, issues, duplicates, total };
};

/** 每笔交易包含的收款人数：受 1232 字节的交易大小限制 */
export const SOL_BATCH = 18;
export const TOKEN_BATCH = 8;

const chunk = <T,>(items: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

export type Batch = { rows: Recipient[]; tx: Transaction };

export const buildSolBatches = (payer: PublicKey, rows: Recipient[]): Batch[] =>
  chunk(rows, SOL_BATCH).map((slice) => ({
    rows: slice,
    tx: new Transaction().add(
      ...slice.map((row) =>
        SystemProgram.transfer({
          fromPubkey: payer,
          toPubkey: new PublicKey(row.address),
          lamports: row.amount,
        }),
      ),
    ),
  }));

/** 向每个收款人的关联 Token 账户转账，账户不存在时由付款人出租金创建 */
export const buildTokenBatches = (payer: PublicKey, mint: MintInfo, rows: Recipient[]): Batch[] => {
  const source = getAssociatedTokenAddressSync(mint.address, payer, true, mint.program);
  return chunk(rows, TOKEN_BATCH).map((slice) => {
    const tx = new Transaction();
    for (const row of slice) {
      const owner = new PublicKey(row.address);
      const ata = getAssociatedTokenAddressSync(mint.address, owner, true, mint.program);
      tx.add(
        createAssociatedTokenAccountIdempotentInstruction(payer, ata, owner, mint.address, mint.program),
        createTransferCheckedInstruction(source, mint.address, ata, payer, row.amount, mint.decimals, [], mint.program),
      );
    }
    return { rows: slice, tx };
  });
};

/** 付款人可用余额（最小单位）：SOL 余额，或其关联 Token 账户余额（账户不存在视为 0） */
export const fetchBalance = async (
  connection: Connection,
  owner: PublicKey,
  mint: MintInfo | null,
): Promise<bigint> => {
  if (!mint) return BigInt(await connection.getBalance(owner, "confirmed"));
  const source = getAssociatedTokenAddressSync(mint.address, owner, true, mint.program);
  try {
    const { value } = await connection.getTokenAccountBalance(source, "confirmed");
    return BigInt(value.amount);
  } catch {
    return 0n;
  }
};
