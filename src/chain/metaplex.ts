import { PublicKey, SystemProgram, TransactionInstruction, type Connection } from "@solana/web3.js";

/** Metaplex Token Metadata 程序 */
export const METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

export const MAX_NAME_LENGTH = 32;
export const MAX_SYMBOL_LENGTH = 10;
export const MAX_URI_LENGTH = 200;

const METADATA_V1_KEY = 4;
const CREATE_METADATA_ACCOUNT_V3 = 33;
const UPDATE_METADATA_ACCOUNT_V2 = 15;

export type MetadataFields = { name: string; symbol: string; uri: string };

export type MetaplexMetadata = MetadataFields & {
  address: PublicKey;
  updateAuthority: PublicKey;
  isMutable: boolean;
  /** 版税 + 创作者、合集、使用次数的原始 borsh 字节；更新时原样写回，避免丢失 */
  preserved: { feeAndCreators: Uint8Array; collection: Uint8Array; uses: Uint8Array };
};

export const findMetadataAddress = (mint: PublicKey) =>
  PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("metadata"), METADATA_PROGRAM_ID.toBytes(), mint.toBytes()],
    METADATA_PROGRAM_ID,
  )[0];

const utf8 = new TextEncoder();

const concat = (...parts: (Uint8Array | number[])[]) => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const borshString = (text: string) => {
  const bytes = utf8.encode(text);
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, bytes.length, true);
  return concat(length, bytes);
};

/** 解析 Metadata 账户；不是有效的 Metadata 时返回 null */
export const parseMetadata = (address: PublicKey, data: Uint8Array): MetaplexMetadata | null => {
  if (data.length < 70 || data[0] !== METADATA_V1_KEY) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const decoder = new TextDecoder();
  let offset = 1;
  const take = (length: number) => {
    if (offset + length > data.length) throw new RangeError("metadata truncated");
    const bytes = data.subarray(offset, offset + length);
    offset += length;
    return bytes;
  };
  const readString = () => {
    const length = view.getUint32(offset, true);
    offset += 4;
    // 旧账户会用 \0 把字符串补到定长
    return decoder.decode(take(length)).replace(/\0+$/, "");
  };
  /** Option<T>：1 字节标记 + 定长内容 */
  const takeOption = (size: number) => (data[offset] === 1 ? take(1 + size) : take(1));

  try {
    const updateAuthority = new PublicKey(take(32));
    take(32); // mint
    const name = readString();
    const symbol = readString();
    const uri = readString();
    const feeStart = offset;
    take(2); // seller fee basis points
    if (take(1)[0] === 1) {
      const count = view.getUint32(offset, true);
      offset += 4;
      take(count * 34);
    }
    const feeAndCreators = data.slice(feeStart, offset);
    take(1); // primary sale happened
    const isMutable = take(1)[0] === 1;
    takeOption(1); // edition nonce
    takeOption(1); // token standard
    const collection = takeOption(33).slice();
    const uses = takeOption(17).slice();
    return { address, updateAuthority, name, symbol, uri, isMutable, preserved: { feeAndCreators, collection, uses } };
  } catch {
    return null;
  }
};

export const fetchMetadata = async (
  connection: Connection,
  mint: PublicKey,
): Promise<MetaplexMetadata | null> => {
  const address = findMetadataAddress(mint);
  const info = await connection.getAccountInfo(address);
  if (!info || !info.owner.equals(METADATA_PROGRAM_ID)) return null;
  return parseMetadata(address, info.data);
};

const EMPTY_PRESERVED: MetaplexMetadata["preserved"] = {
  feeAndCreators: new Uint8Array([0, 0, 0]),
  collection: new Uint8Array([0]),
  uses: new Uint8Array([0]),
};

const dataV2 = (fields: MetadataFields, preserved = EMPTY_PRESERVED) =>
  concat(
    borshString(fields.name),
    borshString(fields.symbol),
    borshString(fields.uri),
    preserved.feeAndCreators,
    preserved.collection,
    preserved.uses,
  );

/** CreateMetadataAccountV3：为还没有 Metadata 的 Mint 写入名称 / 符号 / URI，需要铸币权限签名 */
export const createMetadataInstruction = (input: {
  mint: PublicKey;
  mintAuthority: PublicKey;
  payer: PublicKey;
  updateAuthority: PublicKey;
  fields: MetadataFields;
  isMutable: boolean;
}) =>
  new TransactionInstruction({
    programId: METADATA_PROGRAM_ID,
    keys: [
      { pubkey: findMetadataAddress(input.mint), isSigner: false, isWritable: true },
      { pubkey: input.mint, isSigner: false, isWritable: false },
      { pubkey: input.mintAuthority, isSigner: true, isWritable: false },
      { pubkey: input.payer, isSigner: true, isWritable: true },
      { pubkey: input.updateAuthority, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(
      concat([CREATE_METADATA_ACCOUNT_V3], dataV2(input.fields), [input.isMutable ? 1 : 0], [0]),
    ),
  });

/** UpdateMetadataAccountV2：更新名称 / 符号 / URI，可同时设为不可变；需要更新权限签名 */
export const updateMetadataInstruction = (input: {
  metadata: MetaplexMetadata;
  updateAuthority: PublicKey;
  fields: MetadataFields;
  /** 设为不可变后无法再修改，也无法改回 */
  makeImmutable: boolean;
}) =>
  new TransactionInstruction({
    programId: METADATA_PROGRAM_ID,
    keys: [
      { pubkey: input.metadata.address, isSigner: false, isWritable: true },
      { pubkey: input.updateAuthority, isSigner: true, isWritable: false },
    ],
    data: Buffer.from(
      concat(
        [UPDATE_METADATA_ACCOUNT_V2],
        [1],
        dataV2(input.fields, input.metadata.preserved),
        [0], // new update authority: None
        [0], // primary sale happened: None
        input.makeImmutable ? [1, 0] : [0],
      ),
    ),
  });
