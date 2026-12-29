import {
  ExtensionType,
  LENGTH_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TYPE_SIZE,
  createAssociatedTokenAccountInstruction,
  createInitializeInstruction,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  createInitializeTransferFeeConfigInstruction,
  createMintToInstruction,
  getAccountLen,
  getAssociatedTokenAddressSync,
  getMintLen,
} from "@solana/spl-token";
import { Keypair, SystemProgram, Transaction, type Connection, type PublicKey } from "@solana/web3.js";
import { U64_MAX } from "../../src/chain/amount";

export type Token2022Input = {
  name: string;
  symbol: string;
  /** 指向链下 JSON 的链接，可为空 */
  uri: string;
  decimals: number;
  /** 初始供应量（最小单位） */
  supply: bigint;
  /** 转账手续费（基点，100 = 1%）；0 表示不启用转账费扩展 */
  feeBps: number;
  /** 单笔转账手续费上限（最小单位）；null 表示不设上限 */
  maxFee: bigint | null;
  /** 是否保留冻结权限 */
  keepFreezeAuthority: boolean;
};

/** 每个签名的基础手续费（lamports）；创建交易需要付款人 + Mint 两个签名 */
const SIGNATURE_FEE = 5000;

const utf8Length = (text: string) => new TextEncoder().encode(text).length;

/** 固定长度的 Mint 扩展；元数据本体是变长的，初始化时由程序自动扩容 */
const mintExtensions = (input: Pick<Token2022Input, "feeBps">) =>
  input.feeBps > 0
    ? [ExtensionType.TransferFeeConfig, ExtensionType.MetadataPointer]
    : [ExtensionType.MetadataPointer];

/** Mint 内元数据扩展占用的字节：TLV 头 + 更新权限 + Mint + 三个字符串 + 空的附加字段表 */
const metadataLen = (input: Pick<Token2022Input, "name" | "symbol" | "uri">) =>
  TYPE_SIZE +
  LENGTH_SIZE +
  32 +
  32 +
  (4 + utf8Length(input.name)) +
  (4 + utf8Length(input.symbol)) +
  (4 + utf8Length(input.uri)) +
  4;

const accountExtensions = (input: Pick<Token2022Input, "feeBps">) =>
  input.feeBps > 0
    ? [ExtensionType.ImmutableOwner, ExtensionType.TransferFeeAmount]
    : [ExtensionType.ImmutableOwner];

/** 预估创建花费：Mint（含元数据）与关联 Token 账户的免租押金 + 两个签名的手续费 */
export const estimateCreateCostLamports = async (
  connection: Connection,
  input: Pick<Token2022Input, "name" | "symbol" | "uri" | "feeBps">,
): Promise<number> => {
  const [mintRent, ataRent] = await Promise.all([
    connection.getMinimumBalanceForRentExemption(getMintLen(mintExtensions(input)) + metadataLen(input)),
    connection.getMinimumBalanceForRentExemption(getAccountLen(accountExtensions(input))),
  ]);
  return mintRent + ataRent + SIGNATURE_FEE * 2;
};

/**
 * 一笔交易创建 Token-2022：名称 / 符号 / URI 直接写在 Mint 账户内，可选转账手续费，
 * 并把初始供应量铸造到付款人的关联账户。所有权限归付款人。
 */
export const buildCreateToken2022Tx = async (
  connection: Connection,
  payer: PublicKey,
  input: Token2022Input,
): Promise<{ tx: Transaction; mint: Keypair }> => {
  const mint = Keypair.generate();
  const mintLen = getMintLen(mintExtensions(input));
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen(input));
  const ata = getAssociatedTokenAddressSync(mint.publicKey, payer, false, TOKEN_2022_PROGRAM_ID);

  const tx = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: mint.publicKey,
      space: mintLen,
      lamports,
      programId: TOKEN_2022_PROGRAM_ID,
    }),
  );
  if (input.feeBps > 0) {
    tx.add(
      createInitializeTransferFeeConfigInstruction(
        mint.publicKey,
        payer,
        payer,
        input.feeBps,
        input.maxFee ?? U64_MAX,
        TOKEN_2022_PROGRAM_ID,
      ),
    );
  }
  tx.add(
    createInitializeMetadataPointerInstruction(mint.publicKey, payer, mint.publicKey, TOKEN_2022_PROGRAM_ID),
    createInitializeMintInstruction(
      mint.publicKey,
      input.decimals,
      payer,
      input.keepFreezeAuthority ? payer : null,
      TOKEN_2022_PROGRAM_ID,
    ),
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint.publicKey,
      updateAuthority: payer,
      mint: mint.publicKey,
      mintAuthority: payer,
      name: input.name,
      symbol: input.symbol,
      uri: input.uri,
    }),
    createAssociatedTokenAccountInstruction(payer, ata, payer, mint.publicKey, TOKEN_2022_PROGRAM_ID),
    createMintToInstruction(mint.publicKey, ata, payer, input.supply, [], TOKEN_2022_PROGRAM_ID),
  );

  return { tx, mint };
};

/** "1.5" → 150 基点；非法或超出 0–100% 返回 null，最多两位小数 */
export const parseFeePercent = (value: string): number | null => {
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const bps = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return bps <= 10_000 ? bps : null;
};
