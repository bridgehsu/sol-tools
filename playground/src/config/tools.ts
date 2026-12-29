import type { Locale } from "../../../src/i18n";

export type ToolMeta = {
  name: string;
  hint: string;
};

/** 本地预览用的展示名；商店侧以后台配置为准 */
export const TOOL_META: Record<string, Record<Locale, ToolMeta>> = {
  "address-lookup-table": {
    zh: { name: "地址查找表", hint: "创建与管理 ALT" },
    en: { name: "Address lookup table", hint: "Create and manage ALTs" },
  },
  "burn-tokens": {
    zh: { name: "销毁代币", hint: "销毁余额并关闭账户" },
    en: { name: "Burn tokens", hint: "Burn balances and close accounts" },
  },
  "claim-fees": {
    zh: { name: "领取费用", hint: "领取 Token-2022 预扣转账费" },
    en: { name: "Claim fees", hint: "Claim Token-2022 withheld transfer fees" },
  },
  "close-empty-accounts": {
    zh: { name: "关闭空账户", hint: "回收空 Token 账户租金" },
    en: { name: "Close empty accounts", hint: "Reclaim rent from empty token accounts" },
  },
  "create-token": {
    zh: { name: "创建代币", hint: "创建 SPL Token 并铸造" },
    en: { name: "Create token", hint: "Create and mint an SPL token" },
  },
  "create-token-2022": {
    zh: { name: "创建 Token-2022", hint: "创建扩展版代币" },
    en: { name: "Create Token-2022", hint: "Create an extended token" },
  },
  "derive-address": {
    zh: { name: "地址推导", hint: "推导 ATA 与 PDA" },
    en: { name: "Derive address", hint: "Derive ATAs and PDAs" },
  },
  "devnet-faucet": {
    zh: { name: "测试币水龙头", hint: "Devnet 申请 SOL" },
    en: { name: "Devnet faucet", hint: "Request devnet SOL" },
  },
  "freeze-account": {
    zh: { name: "冻结账户", hint: "冻结 / 解冻 Token 账户" },
    en: { name: "Freeze account", hint: "Freeze or thaw token accounts" },
  },
  "holder-snapshot": {
    zh: { name: "持有人快照", hint: "导出持有人分布" },
    en: { name: "Holder snapshot", hint: "Export holder distribution" },
  },
  "mint-tokens": {
    zh: { name: "增发代币", hint: "铸造新代币到钱包" },
    en: { name: "Mint tokens", hint: "Mint new tokens to a wallet" },
  },
  "multi-sender": {
    zh: { name: "批量转账", hint: "一次签名多笔转账" },
    en: { name: "Multi-sender", hint: "Multiple transfers, one signature" },
  },
  "priority-fees": {
    zh: { name: "优先费查询", hint: "查看近期 priority fee" },
    en: { name: "Priority fees", hint: "Check recent priority fees" },
  },
  "revoke-authority": {
    zh: { name: "放弃权限", hint: "放弃 Mint / Freeze 权限" },
    en: { name: "Revoke authority", hint: "Give up mint or freeze authority" },
  },
  "revoke-delegates": {
    zh: { name: "撤销授权", hint: "撤销 Token 委托额度" },
    en: { name: "Revoke delegates", hint: "Revoke token delegate allowances" },
  },
  "send-memo": {
    zh: { name: "链上留言", hint: "写入 Memo / 文件指纹" },
    en: { name: "Send memo", hint: "Write on-chain memos and file hashes" },
  },
  "sign-message": {
    zh: { name: "签名消息", hint: "钱包签名验证身份" },
    en: { name: "Sign message", hint: "Sign to verify wallet ownership" },
  },
  "solana-pay-qr": {
    zh: { name: "Solana Pay 收款码", hint: "生成收款链接与二维码" },
    en: { name: "Solana Pay QR", hint: "Generate payment links and QR codes" },
  },
  "stake-accounts": {
    zh: { name: "质押账户", hint: "管理质押与提取" },
    en: { name: "Stake accounts", hint: "Manage staking and withdrawals" },
  },
  "token-inspector": {
    zh: { name: "代币检查", hint: "检查 Mint 风险与持有人" },
    en: { name: "Token inspector", hint: "Inspect mint risks and holders" },
  },
  "token-metadata": {
    zh: { name: "代币元数据", hint: "读写 Metaplex 元数据" },
    en: { name: "Token metadata", hint: "Read and write Metaplex metadata" },
  },
  "tx-inspector": {
    zh: { name: "交易检查", hint: "解析交易指令与余额变化" },
    en: { name: "TX inspector", hint: "Decode instructions and balance changes" },
  },
  "upload-arweave": {
    zh: { name: "上传 Arweave", hint: "通过 Irys 上传永久文件" },
    en: { name: "Upload to Arweave", hint: "Upload permanent files via Irys" },
  },
  "vanity-address": {
    zh: { name: "靓号地址", hint: "生成自定义前后缀地址" },
    en: { name: "Vanity address", hint: "Generate custom prefix/suffix addresses" },
  },
  "wrap-sol": {
    zh: { name: "包装 SOL", hint: "SOL ↔ wSOL 互转" },
    en: { name: "Wrap SOL", hint: "Convert between SOL and wSOL" },
  },
  transfer: {
    zh: { name: "单笔转账", hint: "发送 SOL 或代币" },
    en: { name: "Transfer", hint: "Send SOL or a token" },
  },
  "tx-lookup": {
    zh: { name: "查询交易", hint: "按签名查看交易" },
    en: { name: "Transaction lookup", hint: "Look up a transaction by signature" },
  },
  "account-lookup": {
    zh: { name: "查询地址", hint: "查看任意账户" },
    en: { name: "Account lookup", hint: "Inspect any address" },
  },
  "wallet-holdings": {
    zh: { name: "钱包持仓", hint: "列出 SOL 与代币" },
    en: { name: "Wallet holdings", hint: "List SOL and token balances" },
  },
  "stake-sol": {
    zh: { name: "新建质押", hint: "创建并委托质押账户" },
    en: { name: "Stake SOL", hint: "Create and delegate a stake account" },
  },
  "network-status": {
    zh: { name: "网络状态", hint: "查看 slot、epoch 与 TPS" },
    en: { name: "Network status", hint: "Slot, epoch and throughput" },
  },
  "format-check": {
    zh: { name: "格式校验", hint: "校验地址、签名或交易" },
    en: { name: "Format check", hint: "Validate an address, signature or transaction" },
  },
  "sol-convert": {
    zh: { name: "SOL 换算", hint: "SOL 与 lamports 互转" },
    en: { name: "SOL converter", hint: "Convert SOL and lamports" },
  },
};

export const getToolMeta = (id: string, locale: Locale): ToolMeta | null =>
  TOOL_META[id]?.[locale] ?? null;
