import { createGenericFileFromBrowserFile } from "@metaplex-foundation/umi";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { walletAdapterIdentity } from "@metaplex-foundation/umi-signer-wallet-adapters";
import { irysUploader } from "@metaplex-foundation/umi-uploader-irys";
import type { WalletContextState } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";

export type UploadNetwork = "devnet" | "mainnet";

export type UploadErrorCode = "noUri";

/** 业务错误：只带错误码，文案由页面按语言翻译 */
export class UploadError extends Error {
  constructor(readonly code: UploadErrorCode) {
    super(code);
    this.name = "UploadError";
  }
}

const irysAddress = (network: UploadNetwork) =>
  network === "devnet" ? "https://devnet.irys.xyz" : "https://node1.irys.xyz/";

export const makeUmi = (
  endpoint: string,
  wallet: WalletContextState,
  network: UploadNetwork
) => {
  const umi = createUmi(endpoint);
  umi.use(irysUploader({ address: irysAddress(network) }));
  umi.use(walletAdapterIdentity(wallet));
  return umi;
};

export const estimateUploadCostSol = async (
  endpoint: string,
  wallet: WalletContextState,
  network: UploadNetwork,
  file: File
): Promise<number> => {
  const umi = makeUmi(endpoint, wallet, network);
  const generic = await createGenericFileFromBrowserFile(file);
  const price = await umi.uploader.getUploadPrice([generic]);
  return Number(price.basisPoints.toString()) / LAMPORTS_PER_SOL;
};

export const uploadFile = async (
  endpoint: string,
  wallet: WalletContextState,
  network: UploadNetwork,
  file: File
): Promise<string> => {
  const umi = makeUmi(endpoint, wallet, network);
  const generic = await createGenericFileFromBrowserFile(file);
  const [uri] = await umi.uploader.upload([generic]);
  if (!uri) throw new UploadError("noUri");
  return network === "devnet"
    ? uri.replace("https://arweave.net", "https://devnet.irys.xyz")
    : uri.replace("https://arweave.net", "https://node1.irys.xyz");
};
