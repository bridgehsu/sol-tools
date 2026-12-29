import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro: "Get free test SOL on Devnet or Testnet to pay for transactions while you build and test.",
    mainnetNote: "Airdrops only exist on Devnet and Testnet. Switch the network to use the faucet — real SOL cannot be airdropped.",
    network: "Network",
    recipient: "Recipient",
    balance: "Current balance: {sol} SOL",
    amount: "Amount",
    request: "Request {sol} SOL",
    requesting: "Requesting…",
    receivedOk: "Airdropped {sol} SOL to {address}.",
    rateLimited:
      "The public faucet is rate-limited right now. Try a smaller amount, wait a while, or use faucet.solana.com.",
    failed: "Airdrop failed",
  },
  zh: {
    intro: "在 Devnet 或 Testnet 领取免费的测试 SOL，用于开发和测试时支付交易费用。",
    mainnetNote: "只有 Devnet 和 Testnet 提供空投，请切换网络后使用水龙头；真实的 SOL 无法空投。",
    network: "网络",
    recipient: "接收地址",
    balance: "当前余额：{sol} SOL",
    amount: "数量",
    request: "领取 {sol} SOL",
    requesting: "领取中…",
    receivedOk: "已向 {address} 空投 {sol} SOL。",
    rateLimited: "公共水龙头当前被限流，请减少数量、稍后再试，或前往 faucet.solana.com 领取。",
    failed: "空投失败",
  },
});
