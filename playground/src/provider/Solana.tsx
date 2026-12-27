import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { clusterApiUrl } from "@solana/web3.js";
import { DEFAULT_NETWORK, getNetwork, type NetworkId } from "../config/network";

type NetworkCtx = {
  network: NetworkId;
  setNetwork: (next: NetworkId) => void;
};

const Ctx = createContext<NetworkCtx | null>(null);

/** 当前网络 + Connection / Wallet Provider；切网络时重建 endpoint 与钱包适配器 */
export const SolanaProvider = ({ children }: { children: ReactNode }) => {
  const [network, setNetwork] = useState<NetworkId>(DEFAULT_NETWORK);
  const { adapter } = getNetwork(network);

  const endpoint = useMemo(() => clusterApiUrl(adapter), [adapter]);
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter({ network: adapter })],
    [adapter],
  );
  const value = useMemo(() => ({ network, setNetwork }), [network]);

  return (
    <Ctx.Provider value={value}>
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider wallets={wallets} autoConnect>
          {children}
        </WalletProvider>
      </ConnectionProvider>
    </Ctx.Provider>
  );
};

export const useNetwork = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useNetwork outside SolanaProvider");
  return ctx;
};
