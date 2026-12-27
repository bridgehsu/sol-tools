import { defineMessages } from "@/i18n";

export const messages = defineMessages({
  en: {
    intro: "Set decimals and initial supply, then connect your wallet to create an SPL token and mint it to your account.",
    failed: "Operation failed",
    decimalsInvalid: "Decimals must be an integer from 0 to 9",
    supplyInvalid: "Supply must be greater than 0",
    createdOk: "Created {name} ({symbol}). Mint: {mint}. Signature: {sig}",
    name: "Name",
    symbol: "Symbol",
    decimals: "Decimals",
    supply: "Initial supply",
    creating: "Creating…",
    create: "Create token",
  },
  zh: {
    intro: "填写精度与初始供应量，连接钱包后创建 SPL Token 并铸造到你的账户。",
    failed: "操作失败",
    decimalsInvalid: "精度需为 0–9 的整数",
    supplyInvalid: "供应量需大于 0",
    createdOk: "已创建 {name} ({symbol})。Mint：{mint}。签名：{sig}",
    name: "名称",
    symbol: "符号",
    decimals: "精度",
    supply: "初始供应量",
    creating: "创建中…",
    create: "创建 Token",
  },
});
