import {
  ACCOUNT_SIZE,
  AccountState,
  DefaultAccountStateLayout,
  ExtensionType,
  MintCloseAuthorityLayout,
  PermanentDelegateLayout,
  TransferFeeConfigLayout,
  TransferHookLayout,
  TOKEN_2022_PROGRAM_ID,
  getExtensionData,
  getTokenMetadata,
  unpackMint as unpackMintRaw,
} from "@solana/spl-token";
import { PublicKey, type Connection } from "@solana/web3.js";
import { MintError, fetchMint } from "../../src/chain/mint";
import { fetchMetadata, type MetaplexMetadata } from "../../src/chain/metaplex";

export { MintError };
export type { MintErrorCode } from "../../src/chain/mint";

export type RiskLevel = "good" | "warn" | "danger";

export type Finding = {
  id: string;
  level: RiskLevel;
  /** 需要插值的文案键与变量，由页面翻译 */
  detail?: Record<string, string>;
};

export type ExtensionInfo = {
  id: string;
  /** 需要插值的文案键与变量 */
  detail?: Record<string, string>;
};

export type Holder = {
  owner: string;
  amount: bigint;
  /** 占总供应量的百分比，最多两位小数 */
  percent: number;
};

export type TokenReport = {
  name: string | null;
  symbol: string | null;
  metaplex: MetaplexMetadata | null;
  token2022Name: string | null;
  token2022Symbol: string | null;
  program: string;
  decimals: number;
  supply: bigint;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  extensions: ExtensionInfo[];
  findings: Finding[];
  holders: Holder[] | null;
  top10Percent: number | null;
};

const HOLDER_LIMIT = 100;

const text = (value: PublicKey | null) => (value ? value.toBase58() : null);

const percentOf = (amount: bigint, supply: bigint) =>
  supply > 0n ? Math.round((Number(amount) / Number(supply)) * 10000) / 100 : 0;

const safeLayout = <T,>(layout: { decode: (data: Buffer) => T }, data: Buffer | null): T | null => {
  if (!data) return null;
  try {
    return layout.decode(data);
  } catch {
    return null;
  }
};

/** 读取 Token-2022 Mint 扩展并生成风险结论 */
const analyzeExtensions = (mint: { tlvData: Buffer }) => {
  const tlv = mint.tlvData;
  const extensions: ExtensionInfo[] = [];
  const findings: Finding[] = [];
  const has = (type: ExtensionType) => getExtensionData(type, tlv) !== null;

  if (has(ExtensionType.TransferFeeConfig)) {
    const fee = safeLayout(TransferFeeConfigLayout, getExtensionData(ExtensionType.TransferFeeConfig, tlv));
    const newer = fee?.newerTransferFee;
    if (newer && newer.transferFeeBasisPoints > 0) {
      extensions.push({ id: "fee", detail: { bps: String(newer.transferFeeBasisPoints) } });
      findings.push({ id: "transferFee", level: "warn" });
    }
  }
  if (has(ExtensionType.PermanentDelegate)) {
    const pd = safeLayout(PermanentDelegateLayout, getExtensionData(ExtensionType.PermanentDelegate, tlv));
    extensions.push({ id: "permanentDelegate", detail: { address: text(pd?.delegate ?? null) ?? "" } });
    findings.push({ id: "permanentDelegate", level: "danger" });
  }
  if (has(ExtensionType.TransferHook)) {
    const hook = safeLayout(TransferHookLayout, getExtensionData(ExtensionType.TransferHook, tlv));
    extensions.push({ id: "transferHook", detail: { program: text(hook?.programId ?? null) ?? "" } });
    findings.push({ id: "transferHook", level: "warn" });
  }
  if (has(ExtensionType.DefaultAccountState)) {
    const das = safeLayout(DefaultAccountStateLayout, getExtensionData(ExtensionType.DefaultAccountState, tlv));
    if (das?.state === AccountState.Frozen) {
      extensions.push({ id: "defaultFrozen" });
      findings.push({ id: "defaultFrozen", level: "danger" });
    }
  }
  if (has(ExtensionType.NonTransferable)) {
    extensions.push({ id: "nonTransferable" });
    findings.push({ id: "nonTransferable", level: "warn" });
  }
  if (has(ExtensionType.MemoTransfer)) extensions.push({ id: "memoTransfer" });
  if (has(ExtensionType.MintCloseAuthority)) {
    const close = safeLayout(MintCloseAuthorityLayout, getExtensionData(ExtensionType.MintCloseAuthority, tlv));
    extensions.push({ id: "mintClose", detail: { address: text(close?.closeAuthority ?? null) ?? "" } });
  }
  if (has(ExtensionType.PausableConfig)) {
    extensions.push({ id: "pausable" });
    findings.push({ id: "pausable", level: "warn" });
  }
  if (has(ExtensionType.PermissionedBurn)) {
    extensions.push({ id: "permissionedBurn" });
    findings.push({ id: "permissionedBurn", level: "warn" });
  }
  return { extensions, findings };
};

/** 生成完整的 Token 报告；holders 在 RPC 不支持时为 null */
export const inspectToken = async (connection: Connection, mintAddress: string): Promise<TokenReport> => {
  const mint = await fetchMint(connection, mintAddress);
  const address = mint.address;

  const [metaplex, token2022Meta, holders] = await Promise.all([
    fetchMetadata(connection, address).catch(() => null),
    mint.isToken2022 ? getTokenMetadata(connection, address).catch(() => null) : Promise.resolve(null),
    listTopHolders(connection, mint).catch(() => null),
  ]);

  const findings: Finding[] = [];
  findings.push(
    mint.mintAuthority === null
      ? { id: "mintRevoked", level: "good" }
      : { id: "mintActive", level: "warn", detail: { authority: mint.mintAuthority.toBase58() } },
  );
  if (mint.freezeAuthority !== null) {
    findings.push({ id: "freezeActive", level: "warn", detail: { authority: mint.freezeAuthority.toBase58() } });
  }
  if (metaplex?.isMutable === false) findings.push({ id: "metaImmutable", level: "good" });
  else if (metaplex) findings.push({ id: "metaMutable", level: "warn" });
  if (mint.isToken2022) {
    // Token-2022 元数据存在 Mint 的扩展里，updateAuthority 为程序自身地址时等同不可变
    if (getExtensionData(ExtensionType.TokenMetadata, mint.tlvData) !== null) {
      // TokenMetadata 扩展存在即说明链上元数据可被其 updateAuthority 修改
      const onchainInfo = await connection.getAccountInfo(address);
      const onchain = onchainInfo ? unpackMintRaw(address, onchainInfo, TOKEN_2022_PROGRAM_ID) : null;
      const parsed = (onchain as unknown as { tlvParsed?: { updateAuthority?: PublicKey | null } } | null)?.tlvParsed;
      const updateAuthority = parsed?.updateAuthority ?? null;
      findings.push(
        updateAuthority && !updateAuthority.equals(address) && !updateAuthority.equals(TOKEN_2022_PROGRAM_ID)
          ? { id: "metaMutable", level: "warn", detail: { authority: updateAuthority.toBase58() } }
          : { id: "metaImmutable", level: "good" },
      );
    }
  }

  const { extensions, findings: extFindings } = mint.isToken2022 ? analyzeExtensions(mint) : { extensions: [], findings: [] };
  findings.push(...extFindings);

  let top10Percent: number | null = null;
  if (holders && mint.supply > 0n) {
    const top10 = holders.slice(0, 10).reduce((sum, holder) => sum + holder.amount, 0n);
    top10Percent = percentOf(top10, mint.supply);
    if (top10Percent >= 80) findings.push({ id: "concentrated", level: "danger", detail: { percent: String(top10Percent) } });
    else if (top10Percent >= 50) findings.push({ id: "concentrated", level: "warn", detail: { percent: String(top10Percent) } });
  }

  return {
    name: metaplex?.name ?? token2022Meta?.name ?? null,
    symbol: metaplex?.symbol ?? token2022Meta?.symbol ?? null,
    metaplex,
    token2022Name: token2022Meta?.name ?? null,
    token2022Symbol: token2022Meta?.symbol ?? null,
    program: mint.isToken2022 ? "Token-2022" : "SPL Token",
    decimals: mint.decimals,
    supply: mint.supply,
    mintAuthority: text(mint.mintAuthority),
    freezeAuthority: text(mint.freezeAuthority),
    extensions,
    findings,
    holders,
    top10Percent,
  };
};

const listTopHolders = async (connection: Connection, mint: Awaited<ReturnType<typeof fetchMint>>): Promise<Holder[]> => {
  const accounts = await connection.getProgramAccounts(mint.program, {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: mint.address.toBase58() } },
      ...(mint.isToken2022 ? [] : [{ dataSize: ACCOUNT_SIZE }]),
    ],
  });
  const byOwner = new Map<string, bigint>();
  for (const { account } of accounts) {
    if (account.data.length < 72) continue;
    const owner = new PublicKey(account.data.subarray(32, 64)).toBase58();
    const amount = account.data.readBigUInt64LE(64);
    byOwner.set(owner, (byOwner.get(owner) ?? 0n) + amount);
  }
  return [...byOwner.entries()]
    .map(([owner, amount]) => ({ owner, amount, percent: percentOf(amount, mint.supply) }))
    .filter((holder) => holder.amount > 0n)
    .sort((a, b) => (a.amount > b.amount ? -1 : a.amount < b.amount ? 1 : 0))
    .slice(0, HOLDER_LIMIT);
};
