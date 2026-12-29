import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro:
      "Mint additional supply of a token whose mint authority is your wallet, straight to any recipient.",
    recipient: "Recipient",
    recipientHint: "Tokens go to the recipient's associated token account, created if missing.",
    amount: "Amount",
    amountInvalid: "Enter a positive number with at most {decimals} decimals",
    amountTooLarge: "Exceeds the remaining mintable supply ({max})",
    newSupply: "Supply after minting: {supply}",
    authorityRevoked: "Mint authority has been revoked — the supply of this token is fixed forever.",
    authorityOther: "Mint authority is {authority}, not the connected wallet. Only that wallet can mint.",
    mint: "Mint tokens",
    minting: "Minting…",
    mintNeedsWallet: "Connect the wallet that holds the mint authority.",
    mintedOk: "Minted {amount} to {recipient}.",
  },
  zh: {
    intro: "为铸币权限在当前钱包的 Token 增发供应量，直接铸造到任意接收地址。",
    recipient: "接收地址",
    recipientHint: "代币会进入接收方的关联 Token 账户，不存在时自动创建。",
    amount: "数量",
    amountInvalid: "请输入大于 0、最多 {decimals} 位小数的数字",
    amountTooLarge: "超过剩余可增发数量（{max}）",
    newSupply: "增发后供应量：{supply}",
    authorityRevoked: "该 Token 的铸币权限已被放弃，供应量永久固定，无法再增发。",
    authorityOther: "铸币权限属于 {authority}，不是当前钱包，只有该钱包才能增发。",
    mint: "增发代币",
    minting: "增发中…",
    mintNeedsWallet: "请连接持有铸币权限的钱包。",
    mintedOk: "已向 {recipient} 增发 {amount}。",
  },
});
