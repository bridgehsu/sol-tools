import { defineMessages } from "../../src/i18n";

export const messages = defineMessages({
  en: {
    intro: "Convert between SOL and lamports. 1 SOL = 1,000,000,000 lamports. The conversion stays in your browser.",
    sol: "SOL",
    lamports: "Lamports",
    invalidSol: "Enter a SOL amount with at most 9 decimals",
    invalidLamports: "Enter a whole number of lamports",
  },
  zh: {
    intro: "在 SOL 和 lamports 之间换算。1 SOL = 1,000,000,000 lamports。换算只在浏览器里完成。",
    sol: "SOL",
    lamports: "Lamports",
    invalidSol: "请输入最多 9 位小数的 SOL 数量",
    invalidLamports: "请输入整数 lamports",
  },
});
