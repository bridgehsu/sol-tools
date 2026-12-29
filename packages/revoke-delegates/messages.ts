import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro:
      "Find token accounts that still let another address spend your balance (delegate approvals) and revoke them. Old approvals left by dApps are a common way wallets get drained.",
    failed: "Operation failed",
    scan: "Scan approvals",
    rescan: "Rescan",
    scanning: "Scanning…",
    scanNeedsWallet: "Connect your wallet to scan its token approvals.",
    revokeSelected: "Revoke selected ({count})",
    revoking: "Revoking…",
    connectToList: "Connect your wallet to see which addresses can spend your tokens.",
    empty: "No active approvals — nobody else can spend your tokens.",
    delegate: "Spender {delegate}",
    allowance: "Allowance {amount}",
    unlimited: "unlimited",
    balance: "Balance {amount}",
    atRisk: "At risk",
    view: "View",
    revokedOk: "Revoked {count} approval(s).",
  },
  zh: {
    intro:
      "找出仍允许其他地址动用你余额的 Token 账户（委托授权）并撤销。dApp 留下的旧授权是钱包被盗的常见原因。",
    failed: "操作失败",
    scan: "扫描授权",
    rescan: "重新扫描",
    scanning: "扫描中…",
    scanNeedsWallet: "连接钱包后即可扫描其中的 Token 授权。",
    revokeSelected: "撤销所选（{count}）",
    revoking: "撤销中…",
    connectToList: "连接钱包后查看哪些地址可以动用你的代币。",
    empty: "没有生效中的授权，其他人无法动用你的代币。",
    delegate: "被授权方 {delegate}",
    allowance: "授权额度 {amount}",
    unlimited: "无限",
    balance: "余额 {amount}",
    atRisk: "有风险",
    view: "查看",
    revokedOk: "已撤销 {count} 个授权。",
  },
});
