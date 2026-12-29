import {
  AddressLookupTableProgram,
  AddressLookupTableAccount,
  PublicKey,
  SystemProgram,
  Transaction,
  type Connection,
} from "@solana/web3.js";
import { isValidAddress, parseAddress } from "../../src/chain/address";

export type TableInfo = {
  address: string;
  authority: string | null;
  /** 最近 deactivation epoch；null 表示未停用 */
  deactivated: boolean;
  lastExtendedSlot: number;
  addresses: string[];
};

export type AltErrorCode = "invalidTable" | "notFound" | "noAuthority";

/** 业务错误：只带错误码，文案由页面按语言翻译 */
export class AltError extends Error {
  constructor(readonly code: AltErrorCode) {
    super(code);
    this.name = "AltError";
  }
}

export const fetchTable = async (connection: Connection, tableAddress: string): Promise<TableInfo> => {
  const address = parseAddress(tableAddress);
  if (!address) throw new AltError("invalidTable");
  const info = await connection.getAccountInfo(address);
  if (!info || !info.owner.equals(AddressLookupTableProgram.programId)) {
    throw new AltError("notFound");
  }
  const table = new AddressLookupTableAccount({ key: address, state: AddressLookupTableAccount.deserialize(info.data) });
  return {
    address: address.toBase58(),
    authority: table.state.authority?.toBase58() ?? null,
    deactivated: !table.isActive(),
    lastExtendedSlot: Number(table.state.lastExtendedSlot),
    addresses: table.state.addresses.map((a) => a.toBase58()),
  };
};

/** 读取表状态的原始对象（用于构建交易） */
export const fetchTableAccount = async (connection: Connection, tableAddress: string) => {
  const address = parseAddress(tableAddress);
  if (!address) throw new AltError("invalidTable");
  const info = await connection.getAccountInfo(address);
  if (!info || !info.owner.equals(AddressLookupTableProgram.programId)) {
    throw new AltError("notFound");
  }
  return new AddressLookupTableAccount({
    key: address,
    state: AddressLookupTableAccount.deserialize(info.data),
  });
};

/** 扫描 owner 名下的所有地址查找表（authority 过滤） */
export const listTablesByAuthority = async (connection: Connection, authority: PublicKey): Promise<string[]> => {
  const accounts = await connection.getProgramAccounts(AddressLookupTableProgram.programId, {
    filters: [{ memcmp: { offset: 22, bytes: authority.toBase58() } }],
  });
  return accounts.map((a) => a.pubkey.toBase58());
};

/** 创建新表：payer 出资，authority 为管理权限 */
export const buildCreateTableTx = async (
  connection: Connection,
  payer: PublicKey,
  authority: PublicKey,
): Promise<{ tx: Transaction; tableKey: PublicKey }> => {
  const [createIx, tableKey] = AddressLookupTableProgram.createLookupTable({
    authority,
    payer,
    recentSlot: await connection.getSlot("finalized"),
  });
  return { tx: new Transaction().add(createIx), tableKey };
};

const EXTEND_BATCH = 20;

/** 扩展表：把地址追加到表尾；超过单笔上限自动分多笔 */
export const buildExtendTxs = (
  table: AddressLookupTableAccount,
  payer: PublicKey,
  authority: PublicKey,
  addresses: PublicKey[],
): Transaction[] => {
  const txs: Transaction[] = [];
  for (let i = 0; i < addresses.length; i += EXTEND_BATCH) {
    txs.push(
      new Transaction().add(
        AddressLookupTableProgram.extendLookupTable({
          payer,
          authority,
          lookupTable: table.key,
          addresses: addresses.slice(i, i + EXTEND_BATCH),
        }),
      ),
    );
  }
  return txs;
};

/** 停用表：之后无法再扩展，但仍可关闭回收租金 */
export const buildDeactivateTx = (table: AddressLookupTableAccount, authority: PublicKey): Transaction =>
  new Transaction().add(
    AddressLookupTableProgram.deactivateLookupTable({
      lookupTable: table.key,
      authority,
    }),
  );

/** 关闭表：把账户租金退回 authority；需先 deactivate（或等待冷却） */
export const buildCloseTx = (table: AddressLookupTableAccount, authority: PublicKey): Transaction =>
  new Transaction().add(
    AddressLookupTableProgram.closeLookupTable({
      lookupTable: table.key,
      authority,
      recipient: authority,
    }),
  );

export const parseAddressList = (text: string): { addresses: PublicKey[]; invalid: string[] } => {
  const addresses: PublicKey[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/[\s,;]+/).filter(Boolean)) {
    const key = parseAddress(raw);
    if (!key) invalid.push(raw);
    else if (!seen.has(key.toBase58())) {
      seen.add(key.toBase58());
      addresses.push(key);
    }
  }
  return { addresses, invalid };
};
