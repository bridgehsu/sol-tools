import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro:
      "Write a signed, timestamped note on Solana — or the fingerprint of a file — as permanent proof that your wallet recorded it at this moment.",
    mode: "Content",
    modeText: "Text",
    modeFile: "File fingerprint",
    memo: "Memo",
    memoPlaceholder: "e.g. Invoice #1024 paid in full",
    bytes: "{bytes} / {max} bytes",
    tooLong: "Too long: {bytes} / {max} bytes",
    publicNote: "Memos are public and permanent. Never include private data.",
    pickFile: "Choose a file",
    replaceFile: "Choose another file",
    hashing: "Computing fingerprint…",
    fileNote:
      "Only the SHA-256 fingerprint is written on-chain; the file never leaves your browser. Later, anyone holding the same file can recompute the fingerprint and match it to this transaction.",
    fingerprint: "SHA-256 fingerprint",
    hashFailed: "Could not read the file",
    send: "Write on-chain",
    sending: "Writing…",
    sendNeedsWallet: "Connect the wallet that signs the memo.",
    sentOk: "Memo recorded on-chain. Keep the transaction link as your proof.",
  },
  zh: {
    intro: "在 Solana 上写入一段带签名和时间戳的文字，或某个文件的指纹，永久证明你的钱包在此刻记录过它。",
    mode: "内容",
    modeText: "文字",
    modeFile: "文件指纹",
    memo: "备注内容",
    memoPlaceholder: "例如：发票 #1024 已全额支付",
    bytes: "{bytes} / {max} 字节",
    tooLong: "超出长度：{bytes} / {max} 字节",
    publicNote: "Memo 公开且永久保存，请勿写入隐私信息。",
    pickFile: "选择文件",
    replaceFile: "更换文件",
    hashing: "正在计算指纹…",
    fileNote:
      "只有 SHA-256 指纹会写入链上，文件不会离开你的浏览器。之后任何持有同一文件的人都可以重新计算指纹，与这笔交易比对。",
    fingerprint: "SHA-256 指纹",
    hashFailed: "读取文件失败",
    send: "写入链上",
    sending: "写入中…",
    sendNeedsWallet: "请连接用于签名的钱包。",
    sentOk: "Memo 已写入链上，请保存交易链接作为凭证。",
  },
});
