import { defineMessages } from "@/i18n";

export const messages = defineMessages({
  en: {
    intro: "Scan zero-balance SPL / Token-2022 accounts in your wallet and close them to reclaim rent.",
    failed: "Operation failed",
    selectFirst: "Select the empty accounts to close first",
    closedOk: "Closed {count} account(s). Signatures: {sigs}",
    scanning: "Scanning…",
    rescan: "Rescan",
    closing: "Closing…",
    closeSelected: "Close selected ({count})",
    closeAll: "Close all",
    reclaim: "Estimated reclaim: ~{sol} SOL",
    empty: "No empty accounts to close.",
    view: "View",
  },
  zh: {
    intro: "扫描钱包下余额为 0 的 SPL / Token-2022 账户，关闭后回收租金。",
    failed: "操作失败",
    selectFirst: "请先勾选要关闭的空账户",
    closedOk: "已关闭 {count} 个账户。签名：{sigs}",
    scanning: "扫描中…",
    rescan: "重新扫描",
    closing: "关闭中…",
    closeSelected: "关闭所选（{count}）",
    closeAll: "关闭全部",
    reclaim: "预计回收约 {sol} SOL",
    empty: "没有可关闭的空账户。",
    view: "查看",
  },
});
