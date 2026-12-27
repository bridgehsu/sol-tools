import { defineMessages } from "@/i18n";

export const messages = defineMessages({
  en: {
    intro:
      "Select holdings to burn their balance and close the token accounts to reclaim rent. This cannot be undone.",
    failed: "Operation failed",
    selectFirst: "Select the tokens to burn first",
    burnedOk: "Burned and closed {count} account(s). Signatures: {sigs}",
    scanning: "Scanning…",
    rescan: "Rescan",
    burning: "Burning…",
    burnSelected: "Burn selected ({count})",
    empty: "No holdings to burn.",
    balance: "Balance {amount}",
    view: "View",
  },
  zh: {
    intro: "勾选持仓后销毁余额，并关闭对应 Token 账户以回收租金。此操作不可撤销。",
    failed: "操作失败",
    selectFirst: "请先勾选要销毁的代币",
    burnedOk: "已销毁并关闭 {count} 个账户。签名：{sigs}",
    scanning: "扫描中…",
    rescan: "重新扫描",
    burning: "销毁中…",
    burnSelected: "销毁所选（{count}）",
    empty: "没有可销毁的持仓。",
    balance: "余额 {amount}",
    view: "查看",
  },
});
