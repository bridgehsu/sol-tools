export const U64_MAX = 18446744073709551615n;

export const LAMPORTS = 1_000_000_000;

const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 最小单位 → 可读数量；去掉末尾多余的 0，grouped 时整数部分加千分位 */
export const formatAmount = (amount: bigint, decimals: number, grouped = false): string => {
  const base = 10n ** BigInt(decimals);
  const whole = (amount / base).toString();
  const frac = decimals === 0 ? "" : (amount % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${grouped ? group(whole) : whole}${frac ? `.${frac}` : ""}`;
};

/** 可读数量 → 最小单位；允许千分位与空格，非法、为 0、小数位超限或超过 u64 时返回 null */
export const parseAmount = (value: string, decimals: number): bigint | null => {
  const match = /^(\d+)(?:\.(\d*))?$/.exec(value.replace(/[,\s_]/g, ""));
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  if (fraction.length > decimals) return null;
  const amount = BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, "0") || "0");
  return amount > 0n && amount <= U64_MAX ? amount : null;
};

export const formatSol = (lamports: number | bigint, grouped = false) =>
  formatAmount(BigInt(lamports), 9, grouped);
