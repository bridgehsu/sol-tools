export type Cluster = "devnet" | "testnet" | "mainnet-beta";

export type ExplorerKind = "tx" | "token" | "account";

export type ExplorerLink = {
  label: string;
  href: string;
};

/** 按 RPC endpoint 推断网络；无法识别时按主网处理 */
export const clusterOf = (endpoint: string): Cluster => {
  if (endpoint.includes("devnet")) return "devnet";
  if (endpoint.includes("testnet")) return "testnet";
  return "mainnet-beta";
};

export const explorerUrl = (endpoint: string, kind: ExplorerKind, id: string) => {
  const cluster = clusterOf(endpoint);
  const query = cluster === "mainnet-beta" ? "" : `?cluster=${cluster}`;
  return `https://solscan.io/${kind}/${id}${query}`;
};

export const shortId = (id: string, head = 4, tail = 4) =>
  id.length <= head + tail + 1 ? id : `${id.slice(0, head)}…${id.slice(-tail)}`;

export const txLinks = (endpoint: string, signatures: string[]): ExplorerLink[] =>
  signatures.map((sig) => ({ label: shortId(sig, 6, 6), href: explorerUrl(endpoint, "tx", sig) }));
