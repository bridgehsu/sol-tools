import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro:
      "Create a new stake account and delegate it to a validator. The stake and withdraw authorities stay with your wallet. Activation finishes after the current epoch.",
    connectToView: "Connect your wallet to create a stake account.",
    balance: "SOL balance",
    vote: "Validator vote account",
    votePlaceholder: "Vote account address",
    voteInvalid: "Not a valid address",
    amount: "Amount to stake",
    max: "Max",
    amountInvalid: "Enter a positive SOL amount with at most 9 decimals",
    amountTooLarge: "Keep enough SOL for rent and fees",
    rentNote: "About {rent} SOL stays in the stake account as rent and is not delegated as stake.",
    stake: "Stake",
    staking: "Staking…",
    needsWallet: "Connect your wallet to stake.",
    stakedOk: "Staked {amount} SOL. Stake account {account}.",
  },
  zh: {
    intro: "新建一个质押账户并委托给验证者。质押权限和提取权限仍属于你的钱包。委托会在当前 epoch 结束后生效。",
    connectToView: "连接钱包后即可创建质押账户。",
    balance: "SOL 余额",
    vote: "验证者投票账户",
    votePlaceholder: "投票账户地址",
    voteInvalid: "不是有效的地址",
    amount: "质押数量",
    max: "最大",
    amountInvalid: "请输入大于 0、最多 9 位小数的 SOL 数量",
    amountTooLarge: "需留出账户租金和手续费",
    rentNote: "约 {rent} SOL 会留在质押账户里作为租金，不计入委托数量。",
    stake: "质押",
    staking: "质押中…",
    needsWallet: "连接钱包后即可质押。",
    stakedOk: "已质押 {amount} SOL。质押账户 {account}。",
  },
});
