import { Transaction, type PublicKey } from "@solana/web3.js";
import {
  createMetadataInstruction,
  updateMetadataInstruction,
  type MetadataFields,
  type MetaplexMetadata,
} from "../../src/chain/metaplex";
import type { MintInfo } from "../../src/chain/mint";

/** 链上长度限制按 UTF-8 字节计算，中文等字符占多个字节 */
export const byteLength = (text: string) => new TextEncoder().encode(text).length;

export const trimFields = (fields: MetadataFields): MetadataFields => ({
  name: fields.name.trim(),
  symbol: fields.symbol.trim(),
  uri: fields.uri.trim(),
});

/** 首次写入 Metadata：当前钱包需是铸币权限，并成为更新权限 */
export const buildCreateMetadataTx = (
  owner: PublicKey,
  mint: MintInfo,
  fields: MetadataFields,
  isMutable: boolean,
): Transaction =>
  new Transaction().add(
    createMetadataInstruction({
      mint: mint.address,
      mintAuthority: owner,
      payer: owner,
      updateAuthority: owner,
      fields: trimFields(fields),
      isMutable,
    }),
  );

export const buildUpdateMetadataTx = (
  owner: PublicKey,
  metadata: MetaplexMetadata,
  fields: MetadataFields,
  makeImmutable: boolean,
): Transaction =>
  new Transaction().add(
    updateMetadataInstruction({ metadata, updateAuthority: owner, fields: trimFields(fields), makeImmutable }),
  );

/** URI 指向的 JSON 文件模板（Metaplex 同质化代币标准），填好后上传到 Arweave / IPFS */
export const metadataJsonTemplate = (fields: MetadataFields) =>
  JSON.stringify(
    {
      name: fields.name.trim(),
      symbol: fields.symbol.trim(),
      description: "",
      image: "",
    },
    null,
    2,
  );
