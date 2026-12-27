import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";

export type NetworkId = "devnet" | "mainnet-beta";

export type NetworkOption = {
  id: NetworkId;
  label: string;
  adapter: WalletAdapterNetwork;
};

export const NETWORKS: NetworkOption[] = [
  { id: "devnet", label: "Devnet", adapter: WalletAdapterNetwork.Devnet },
  { id: "mainnet-beta", label: "Mainnet", adapter: WalletAdapterNetwork.Mainnet },
];

export const DEFAULT_NETWORK: NetworkId = "devnet";

export const getNetwork = (id: NetworkId): NetworkOption =>
  NETWORKS.find((n) => n.id === id) ?? NETWORKS[0];
