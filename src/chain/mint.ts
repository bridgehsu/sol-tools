import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID, unpackMint } from "@solana/spl-token";
import type { Connection, PublicKey } from "@solana/web3.js";
import { parseAddress } from "./address";

export type MintInfo = {
  address: PublicKey;
  /** 所属 Token 程序：SPL Token 或 Token-2022 */
  program: PublicKey;
  isToken2022: boolean;
  decimals: number;
  supply: bigint;
  mintAuthority: PublicKey | null;
  freezeAuthority: PublicKey | null;
  /** Token-2022 扩展数据，SPL Token 为空 */
  tlvData: Buffer;
};

export type MintErrorCode = "invalidMint" | "mintNotFound" | "notMint";

/** 业务校验错误：只带错误码，文案由页面按语言翻译 */
export class MintError extends Error {
  constructor(readonly code: MintErrorCode) {
    super(code);
    this.name = "MintError";
  }
}

export const TOKEN_PROGRAMS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];

/** 读取 Mint 账户，自动识别 SPL Token / Token-2022 */
export const fetchMint = async (connection: Connection, mintAddress: string): Promise<MintInfo> => {
  const address = parseAddress(mintAddress);
  if (!address) throw new MintError("invalidMint");
  const info = await connection.getAccountInfo(address);
  if (!info) throw new MintError("mintNotFound");
  const program = TOKEN_PROGRAMS.find((id) => id.equals(info.owner));
  if (!program) throw new MintError("notMint");
  try {
    const mint = unpackMint(address, info, program);
    return {
      address,
      program,
      isToken2022: program.equals(TOKEN_2022_PROGRAM_ID),
      decimals: mint.decimals,
      supply: mint.supply,
      mintAuthority: mint.mintAuthority,
      freezeAuthority: mint.freezeAuthority,
      tlvData: mint.tlvData,
    };
  } catch {
    throw new MintError("notMint");
  }
};
