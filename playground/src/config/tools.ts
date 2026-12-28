import type { Locale } from "../../../src/i18n";

export type ToolMeta = {
  name: string;
  hint: string;
};

/** 本地预览用的展示名；商店侧以后台配置为准 */
export const TOOL_META: Record<string, Record<Locale, ToolMeta>> = {
  "close-empty-accounts": {
    zh: { name: "关闭空账户", hint: "回收空 Token 账户租金" },
    en: { name: "Close empty accounts", hint: "Reclaim rent from empty token accounts" },
  },
  "burn-tokens": {
    zh: { name: "销毁代币", hint: "销毁余额并关闭账户" },
    en: { name: "Burn tokens", hint: "Burn balances and close accounts" },
  },
  "create-token": {
    zh: { name: "创建代币", hint: "创建 SPL Token 并铸造" },
    en: { name: "Create token", hint: "Create and mint an SPL token" },
  },
  "upload-arweave": {
    zh: { name: "上传 Arweave", hint: "通过 Irys 上传永久文件" },
    en: { name: "Upload to Arweave", hint: "Upload permanent files via Irys" },
  },
  "claim-fees": {
    zh: { name: "领取费用", hint: "领取 Token-2022 预扣转账费" },
    en: { name: "Claim fees", hint: "Claim Token-2022 withheld transfer fees" },
  },
  "solana-pay-qr": {
    zh: { name: "Solana Pay 收款码", hint: "生成收款链接与二维码" },
    en: { name: "Solana Pay QR", hint: "Generate payment links and QR codes" },
  },
};

export const getToolMeta = (id: string, locale: Locale): ToolMeta | null =>
  TOOL_META[id]?.[locale] ?? null;
