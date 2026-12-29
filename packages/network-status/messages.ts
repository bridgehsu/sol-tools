import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro: "Live view of the connected Solana network: slot, epoch, throughput, software version and the median recent priority fee.",
    refresh: "Refresh",
    failed: "Could not load network status",
    slot: "Slot",
    blockHeight: "Block height",
    epoch: "Epoch",
    progress: "Epoch progress",
    tps: "Recent TPS",
    version: "Solana version",
    fee: "Median priority fee",
    feeUnit: "{fee} microlamports / CU",
    unknown: "Unknown",
  },
  zh: {
    intro: "查看当前连接网络的实时状态：slot、epoch、吞吐量、软件版本，以及最近优先费的中位数。",
    refresh: "刷新",
    failed: "无法加载网络状态",
    slot: "Slot",
    blockHeight: "区块高度",
    epoch: "Epoch",
    progress: "Epoch 进度",
    tps: "最近 TPS",
    version: "Solana 版本",
    fee: "优先费中位数",
    feeUnit: "{fee} microlamports / CU",
    unknown: "未知",
  },
});
