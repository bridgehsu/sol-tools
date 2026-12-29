import {
  SystemProgram,
  VersionedTransaction,
  type Connection,
} from "@solana/web3.js";
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { MEMO_PROGRAM_ID } from "../../src/chain/memo-program";
import { decodeBase58, isBase58 } from "../../src/chain/base58";

export type TxFormat = "base64" | "base58";

/** base64 以大写/小写字母数字+/= 开头，长度通常是 4 的倍数；base58 交易通常以 1–9/A–Z/a–k 开头且无 +/= */
export const detectTxFormat = (text: string): TxFormat | null => {
  const trimmed = text.trim();
  if (!trimmed) return null;
  // base64：允许 A–Z a–z 0–9 + / =
  if (/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) && trimmed.length % 4 === 0 && trimmed.length > 40) return "base64";
  if (isBase58(trimmed) && trimmed.length > 40) return "base58";
  return null;
};

export const decodeTxBytes = (text: string): Uint8Array | null => {
  const format = detectTxFormat(text);
  if (!format) return null;
  if (format === "base58") return decodeBase58(text.trim());
  try {
    const bin = atob(text.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
};

/** 解析后的交易视图：静态账户 + 从地址表解析出来的动态账户 */
export type ParsedTx = {
  version: number | "legacy";
  payer: string;
  fee: number;
  recentBlockhash: string;
  signatures: number;
  instructions: ParsedIx[];
  computeLimit: number | null;
  loadedTables: number;
};

export type ParsedIx = {
  program: string;
  programLabel: string;
  /** 人类可读的指令摘要，如 "Transfer 1.5 SOL" */
  detail: string | null;
  accounts: string[];
  dataHex: string;
};

const PROGRAM_LABELS: [string, string][] = [
  [SystemProgram.programId.toBase58(), "System"],
  [TOKEN_PROGRAM_ID.toBase58(), "SPL Token"],
  [TOKEN_2022_PROGRAM_ID.toBase58(), "Token-2022"],
  [MEMO_PROGRAM_ID.toBase58(), "Memo"],
  ["ComputeBudget111111111111111111111111111111", "Compute Budget"],
  ["AddressLookupTab1e1111111111111111111111111", "Address Lookup Table"],
];

const programLabel = (id: string) => PROGRAM_LABELS.find(([p]) => p === id)?.[1] ?? "Unknown";

/** 解码 base64/base58 序列化交易；v0 交易若缺地址表账户会返回 null */
export const parseTransaction = (
  _connection: Connection,
  text: string,
): ParsedTx | null => {
  const bytes = decodeTxBytes(text);
  if (!bytes) return null;
  let tx: VersionedTransaction;
  try {
    tx = VersionedTransaction.deserialize(bytes);
  } catch {
    return null;
  }
  const message = tx.message;
  const version = "version" in message ? message.version : "legacy";

  // v0 交易的动态账户需要地址表数据才能还原，这里只解析静态账户；
  // 动态账户统一显示为 "…"，交易本身不受影响。
  const staticKeys = message.staticAccountKeys;

  const accountAt = (index: number): string => {
    if (index < staticKeys.length) return staticKeys[index].toBase58();
    return "…"; // 动态账户：需要完整表数据，暂不还原
  };

  const programAt = (index: number): string => accountAt(index);

  const instructions: ParsedIx[] = message.compiledInstructions.map((ix) => {
    const program = programAt(ix.programIdIndex);
    const accounts = ix.accountKeyIndexes.map(accountAt);
    return {
      program,
      programLabel: programLabel(program),
      detail: decodeIxDetail(program, ix.data),
      accounts,
      dataHex: Buffer.from(ix.data).toString("hex").slice(0, 64),
    };
  });

  return {
    version,
    payer: staticKeys[0]?.toBase58() ?? "",
    fee: message.header.numRequiredSignatures * 5000,
    recentBlockhash: message.recentBlockhash ?? "",
    signatures: tx.signatures.filter((s) => s && s.some((b) => b !== 0)).length,
    instructions,
    computeLimit: null,
    loadedTables: message.addressTableLookups.length,
  };
};

/** 常见程序的指令解码：返回简短描述或 null */
const decodeIxDetail = (program: string, data: Uint8Array): string | null => {
  if (program === SystemProgram.programId.toBase58() && data.length >= 4) {
    const tag = new DataView(data.buffer, data.byteOffset).getUint32(0, true);
    if (tag === 2 && data.length >= 12) {
      const lamports = new DataView(data.buffer, data.byteOffset).getBigUint64(4, true);
      return `Transfer ${lamports}`;
    }
    if (tag === 0) return "Create account";
  }
  if ((program === TOKEN_PROGRAM_ID.toBase58() || program === TOKEN_2022_PROGRAM_ID.toBase58()) && data.length >= 1) {
    const tag = data[0];
    const names: Record<number, string> = {
      0: "InitializeMint", 1: "InitializeAccount", 3: "Transfer", 7: "MintTo",
      9: "Burn", 11: "CloseAccount", 12: "FreezeAccount", 13: "ThawAccount",
      14: "TransferChecked", 26: "SyncNative", 20: "SetAuthority",
    };
    return names[tag] ?? `Instruction ${tag}`;
  }
  if (program === MEMO_PROGRAM_ID.toBase58()) {
    const text = new TextDecoder().decode(data);
    return text.length > 80 ? `${text.slice(0, 80)}…` : text;
  }
  if (program === "ComputeBudget111111111111111111111111111111" && data.length >= 5) {
    const tag = data[0];
    const limit = new DataView(data.buffer, data.byteOffset).getUint32(1, true);
    return tag === 2 ? `SetComputeUnitLimit ${limit}` : tag === 3 ? `SetComputeUnitPrice ${limit}` : null;
  }
  return null;
};

/** 不签名模拟交易；只用于查看日志和预估消耗，sigVerify 关闭、blockhash 自动替换 */
export const simulateTx = async (
  connection: Connection,
  bytes: Uint8Array,
): Promise<{ logs: string[]; units: number | null; error: string | null }> => {
  const tx = VersionedTransaction.deserialize(bytes);
  const sim = await connection.simulateTransaction(tx, {
    sigVerify: false,
    replaceRecentBlockhash: true,
  });
  const units = (sim.value.unitsConsumed as number | undefined) ?? null;
  const err = sim.value.err ? JSON.stringify(sim.value.err) : null;
  return { logs: sim.value.logs ?? [], units, error: err };
};
