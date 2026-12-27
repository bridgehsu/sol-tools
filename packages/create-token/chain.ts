import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
  getMinimumBalanceForRentExemptAccount,
  getMinimumBalanceForRentExemptMint,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";

export type CreateTokenInput = {
  decimals: number;
  supply: number;
};

/** u64 上限：供应量 × 10^精度 不能超过它 */
export const U64_MAX = 18446744073709551615n;

/** 每个签名的基础手续费（lamports）；创建交易需要付款人 + Mint 两个签名 */
const SIGNATURE_FEE = 5000;

/** 预估创建花费：Mint 与关联 Token 账户的免租押金 + 两个签名的手续费 */
export const estimateCreateCostLamports = async (connection: Connection): Promise<number> => {
  const [mintRent, ataRent] = await Promise.all([
    getMinimumBalanceForRentExemptMint(connection),
    getMinimumBalanceForRentExemptAccount(connection),
  ]);
  return mintRent + ataRent + SIGNATURE_FEE * 2;
};

export const buildCreateTokenTx = async (
  connection: Connection,
  payer: PublicKey,
  input: CreateTokenInput
): Promise<{ tx: Transaction; mint: Keypair; ata: PublicKey }> => {
  const mint = Keypair.generate();
  const lamports = await getMinimumBalanceForRentExemptMint(connection);
  const ata = await getAssociatedTokenAddress(mint.publicKey, payer);
  const amount = BigInt(Math.round(input.supply * 10 ** input.decimals));

  const tx = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: mint.publicKey,
      space: MINT_SIZE,
      lamports,
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeMintInstruction(mint.publicKey, input.decimals, payer, payer),
    createAssociatedTokenAccountInstruction(payer, ata, payer, mint.publicKey),
    createMintToInstruction(mint.publicKey, ata, payer, amount)
  );

  return { tx, mint, ata };
};
