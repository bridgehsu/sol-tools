import { StakeProgram, type Connection, type PublicKey, type Transaction } from "@solana/web3.js";
import { U64_MAX } from "../../src/chain/amount";
import { isIndexUnsupported } from "../../src/chain/errors";

export type StakeStatus = "inactive" | "activating" | "active" | "deactivating";

export type StakeAccount = {
  address: PublicKey;
  lamports: number;
  status: StakeStatus;
  /** 委托的验证者投票账户；未委托时为 null */
  voter: string | null;
  /** 当前钱包是否持有质押权限（可取消质押） */
  isStaker: boolean;
  /** 锁定期未结束时无法提取 */
  locked: boolean;
};

export type StakeOverview = {
  accounts: StakeAccount[];
  /** 距当前 epoch 结束的大致小时数：取消质押后要等到 epoch 结束才能提取 */
  hoursToEpochEnd: number;
};

export type StakeErrorCode = "rpcUnsupported";

/** 业务错误：只带错误码，文案由页面按语言翻译 */
export class StakeError extends Error {
  constructor(readonly code: StakeErrorCode) {
    super(code);
    this.name = "StakeError";
  }
}

/** 质押账户里 Meta.authorized.withdrawer 的偏移：4（枚举）+ 8（免租押金）+ 32（staker） */
const WITHDRAWER_OFFSET = 44;

const SLOT_SECONDS = 0.4;

type ParsedStake = {
  type?: string;
  info?: {
    meta?: {
      authorized?: { staker?: string; withdrawer?: string };
      lockup?: { unixTimestamp?: number; epoch?: number };
    };
    stake?: { delegation?: { voter?: string; activationEpoch?: string; deactivationEpoch?: string } };
  };
};

/** 按激活 / 停用 epoch 判断状态（忽略全网预热、冷却限速，极少数大额质押会多等几个 epoch） */
export const stakeStatus = (
  delegation: { activationEpoch?: string; deactivationEpoch?: string } | undefined,
  epoch: number,
): StakeStatus => {
  if (!delegation) return "inactive";
  const current = BigInt(epoch);
  const deactivation = BigInt(delegation.deactivationEpoch ?? U64_MAX);
  if (deactivation < current) return "inactive";
  if (deactivation === current) return "deactivating";
  return BigInt(delegation.activationEpoch ?? 0) >= current ? "activating" : "active";
};

const ORDER: Record<StakeStatus, number> = { inactive: 0, deactivating: 1, active: 2, activating: 3 };

/** 列出提取权限属于 owner 的全部质押账户 */
export const listStakeAccounts = async (connection: Connection, owner: PublicKey): Promise<StakeOverview> => {
  const [items, epochInfo] = await Promise.all([
    connection
      .getParsedProgramAccounts(StakeProgram.programId, {
        commitment: "confirmed",
        filters: [{ memcmp: { offset: WITHDRAWER_OFFSET, bytes: owner.toBase58() } }],
      })
      .catch((err: unknown) => {
        throw isIndexUnsupported(err) ? new StakeError("rpcUnsupported") : err;
      }),
    connection.getEpochInfo("confirmed"),
  ]);
  const now = Date.now() / 1000;
  const accounts: StakeAccount[] = [];
  for (const item of items) {
    const data = item.account.data;
    if (!("parsed" in data)) continue;
    const parsed = data.parsed as ParsedStake;
    if (parsed.type !== "initialized" && parsed.type !== "delegated") continue;
    const meta = parsed.info?.meta;
    const delegation = parsed.type === "delegated" ? parsed.info?.stake?.delegation : undefined;
    accounts.push({
      address: item.pubkey,
      lamports: item.account.lamports,
      status: stakeStatus(delegation, epochInfo.epoch),
      voter: delegation?.voter ?? null,
      isStaker: meta?.authorized?.staker === owner.toBase58(),
      locked: (meta?.lockup?.unixTimestamp ?? 0) > now || (meta?.lockup?.epoch ?? 0) > epochInfo.epoch,
    });
  }
  accounts.sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.lamports - a.lamports);
  return {
    accounts,
    hoursToEpochEnd: ((epochInfo.slotsInEpoch - epochInfo.slotIndex) * SLOT_SECONDS) / 3600,
  };
};

/** 取消质押：当前 epoch 结束后变为可提取 */
export const buildDeactivateTx = (owner: PublicKey, account: StakeAccount): Transaction =>
  StakeProgram.deactivate({ stakePubkey: account.address, authorizedPubkey: owner });

/** 提取全部余额（含租金）到钱包，质押账户随之关闭 */
export const buildWithdrawTx = (owner: PublicKey, account: StakeAccount): Transaction =>
  StakeProgram.withdraw({
    stakePubkey: account.address,
    authorizedPubkey: owner,
    toPubkey: owner,
    lamports: account.lamports,
  });
