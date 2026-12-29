import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro: "Paste an address, a transaction signature, or a serialized transaction. The check runs locally and does not touch the network.",
    input: "Text to check",
    placeholder: "Address, signature, or base64 / base58 transaction",
    check: "Check",
    address: "Valid address",
    signature: "Valid signature",
    transaction: "Valid transaction",
    unknown: "Not a recognized address, signature, or transaction",
    kind: "Result",
    detail: "Detail",
  },
  zh: {
    intro: "粘贴地址、交易签名或序列化交易。检查在本地完成，不会访问网络。",
    input: "待检查文本",
    placeholder: "地址、签名，或 base64 / base58 交易",
    check: "检查",
    address: "有效地址",
    signature: "有效签名",
    transaction: "有效交易",
    unknown: "无法识别为地址、签名或交易",
    kind: "结果",
    detail: "说明",
  },
});
