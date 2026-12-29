import type { Connection } from "@solana/web3.js";

export type FeeSample = { slot: number; prioritizationFee: number };

export type FeePercentiles = {
  slots: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  p99: number;
  /** lamports per compute unit */
  max: number;
};

const percentile = (sorted: number[], p: number) => {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
};

/** 拉取最近优先费样本并计算分位数；单位 lamports/CU */
export const fetchFeePercentiles = async (connection: Connection): Promise<FeePercentiles> => {
  const samples = await connection.getRecentPrioritizationFees();
  const sorted = samples.map((s) => s.prioritizationFee).sort((a, b) => a - b);
  return {
    slots: samples.length,
    p25: percentile(sorted, 25),
    p50: percentile(sorted, 50),
    p75: percentile(sorted, 75),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    max: sorted[sorted.length - 1] ?? 0,
  };
};

/** 预估某档位的总费用：microLamports/CU * CU / 1e6 = lamports */
export const estimateFeeLamports = (microLamportsPerCu: number, computeUnits: number) =>
  Math.round((microLamportsPerCu * computeUnits) / 1_000_000);

/** lamports → SOL 文本 */
export const lamportsToSol = (lamports: number) => (lamports / 1_000_000_000).toFixed(6);
