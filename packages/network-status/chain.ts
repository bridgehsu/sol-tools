import type { Connection } from "@solana/web3.js";

export type NetworkStatus = {
  slot: number;
  blockHeight: number;
  epoch: number;
  epochProgress: string;
  tps: number | null;
  version: string;
  priorityFee: number | null;
};

export const fetchNetworkStatus = async (connection: Connection): Promise<NetworkStatus> => {
  const [slot, epoch, samples, version, fees] = await Promise.all([
    connection.getSlot("confirmed"),
    connection.getEpochInfo("confirmed"),
    connection.getRecentPerformanceSamples(1),
    connection.getVersion(),
    connection.getRecentPrioritizationFees().catch(() => []),
  ]);
  const sample = samples[0];
  const tps = sample && sample.samplePeriodSecs > 0 ? Math.round(sample.numTransactions / sample.samplePeriodSecs) : null;
  const sorted = fees.map((fee) => fee.prioritizationFee).sort((a, b) => a - b);
  const mid = sorted.length === 0 ? null : sorted[Math.floor(sorted.length / 2)];
  const done = epoch.slotIndex;
  const total = epoch.slotsInEpoch || 1;
  return {
    slot,
    blockHeight: epoch.blockHeight ?? slot,
    epoch: epoch.epoch,
    epochProgress: `${Math.min(100, Math.round((done / total) * 100))}%`,
    tps,
    version: version["solana-core"],
    priorityFee: mid,
  };
};
