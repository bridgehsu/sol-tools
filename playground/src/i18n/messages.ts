import { defineMessages } from "../../../src/i18n";

/** playground 壳层文案（工具页文案在各 packages/<id>/messages.ts） */
export const messages = defineMessages({
  en: {
    topNote: "Local standalone preview, no solskills.com needed",
    crumb: "Current location",
    back: "Back to list",
    network: "Network",
    language: "Language",
    connect: "Connect wallet",
    connecting: "Connecting…",
    disconnect: "Disconnect wallet",
    homeTitle: "Pick a tool",
    homeDesc: "Each page opens on its own to verify the standalone tools in packages.",
    missing: "Tool page not found: {id}",
  },
  zh: {
    topNote: "本地独立预览，不依赖 solskills.com",
    crumb: "当前位置",
    back: "返回列表",
    network: "网络",
    language: "语言",
    connect: "连接钱包",
    connecting: "连接中…",
    disconnect: "断开钱包",
    homeTitle: "选择一个工具",
    homeDesc: "每个页面单独打开，用来验证 packages 里的独立工具。",
    missing: "未找到工具页 {id}",
  },
});
