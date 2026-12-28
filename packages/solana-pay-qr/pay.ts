import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import QRCode from "qrcode";
import type { Cluster } from "../../src/ui/explorer";

export type TokenChoice = "sol" | "usdc" | "custom";

/** USDC Mint：主网为 Circle 官方，devnet / testnet 为 Circle 测试币 */
const USDC_MINT: Record<Cluster, string> = {
  "mainnet-beta": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  devnet: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
  testnet: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
};

export const usdcMintFor = (cluster: Cluster) => USDC_MINT[cluster];

/** 各币种允许的最大小数位；自定义 Token 不查链上精度，按 SPL 上限 9 位校验 */
export const MAX_DECIMALS: Record<TokenChoice, number> = { sol: 9, usdc: 6, custom: 9 };

export type TransferRequest = {
  recipient: string;
  amount?: string;
  splToken?: string;
  reference?: string;
  label?: string;
  message?: string;
  memo?: string;
};

export const isValidAddress = (value: string) => {
  try {
    return new PublicKey(value.trim()).toBase58() === value.trim();
  } catch {
    return false;
  }
};

/** 规范化金额：去掉千分位与首尾空格；不合法返回 null，空串表示由付款方填写 */
export const normalizeAmount = (value: string, maxDecimals: number): string | null => {
  const raw = value.replace(/[,\s_]/g, "");
  if (raw === "") return "";
  const match = /^(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  if (fraction.length > maxDecimals) return null;
  const trimmedFraction = fraction.replace(/0+$/, "");
  const normalized = `${whole.replace(/^0+(?=\d)/, "")}${trimmedFraction ? `.${trimmedFraction}` : ""}`;
  return Number(normalized) > 0 ? normalized : null;
};

/**
 * 按 Solana Pay 转账请求规范拼接链接：
 * solana:<recipient>?amount=&spl-token=&reference=&label=&message=&memo=
 * 文本字段用 encodeURIComponent（空格为 %20），兼容各钱包的解析器。
 */
export const buildTransferUrl = (request: TransferRequest) => {
  const fields: [string, string | undefined][] = [
    ["amount", request.amount],
    ["spl-token", request.splToken],
    ["reference", request.reference],
    ["label", request.label],
    ["message", request.message],
    ["memo", request.memo],
  ];
  const query = fields
    .filter((entry): entry is [string, string] => Boolean(entry[1]?.trim()))
    .map(([key, value]) => `${key}=${encodeURIComponent(value.trim())}`)
    .join("&");
  return `solana:${request.recipient.trim()}${query ? `?${query}` : ""}`;
};

/** 随机 reference：只作为只读账户附加到交易上，用于在链上查找这笔付款 */
export const createReference = () => Keypair.generate().publicKey.toBase58();

const QR_COLORS = { dark: "#111111", light: "#ffffff" };

export const toQrDataUrl = (text: string) =>
  QRCode.toDataURL(text, { errorCorrectionLevel: "M", margin: 2, width: 640, color: QR_COLORS });

export const toQrSvg = (text: string) =>
  QRCode.toString(text, { type: "svg", errorCorrectionLevel: "M", margin: 2, color: QR_COLORS });

/** 查找引用了 reference 的最新成功交易；只说明有人付款，不校验金额与收款人 */
export const findPaymentSignature = async (
  connection: Connection,
  reference: string,
): Promise<string | null> => {
  const [latest] = await connection.getSignaturesForAddress(
    new PublicKey(reference),
    { limit: 1 },
    "confirmed",
  );
  return latest && !latest.err ? latest.signature : null;
};
