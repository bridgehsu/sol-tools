import { useEffect, useMemo, useState } from "react";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import {
  ConnectionProvider,
  WalletProvider,
  useWallet,
} from "@solana/wallet-adapter-react";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { clusterApiUrl } from "@solana/web3.js";
import { listPackagedToolIds } from "../src/index";
import { getToolPage } from "../src/pages/registry";

type NetworkId = "devnet" | "mainnet-beta";

const TOOL_META: Record<string, { name: string; hint: string }> = {
  "close-empty-accounts": { name: "关闭空账户", hint: "回收空 Token 账户租金" },
  "burn-tokens": { name: "销毁代币", hint: "销毁余额并关闭账户" },
  "create-token": { name: "创建代币", hint: "创建 SPL Token 并铸造" },
  "upload-arweave": { name: "上传 Arweave", hint: "通过 Irys 上传永久文件" },
  "claim-fees": { name: "领取费用", hint: "领取 Token-2022 预扣转账费" },
};

const readToolId = () => {
  const raw = window.location.pathname.replace(/^\/+|\/+$/g, "");
  return raw || "";
};

const WalletButton = () => {
  const {
    wallets,
    wallet,
    select,
    connect,
    disconnect,
    connected,
    publicKey,
    connecting,
  } = useWallet();

  useEffect(() => {
    if (wallet && !connected && !connecting) {
      void connect().catch(() => undefined);
    }
  }, [wallet, connected, connecting, connect]);

  const onConnect = () => {
    const preferred =
      wallets.find((w) => w.adapter.name === "Phantom") ?? wallets[0];
    if (!preferred) return;
    select(preferred.adapter.name);
  };

  if (connected && publicKey) {
    const addr = publicKey.toBase58();
    return (
      <button
        type="button"
        className="pg__wallet pg__wallet--on"
        onClick={() => void disconnect()}
        title="断开钱包"
      >
        <span className="pg__dot" aria-hidden="true" />
        {addr.slice(0, 4)}…{addr.slice(-4)}
      </button>
    );
  }

  return (
    <button
      type="button"
      className="pg__wallet"
      onClick={onConnect}
      disabled={connecting}
    >
      {connecting ? "连接中…" : "连接钱包"}
    </button>
  );
};

const Shell = ({
  network,
  onNetwork,
}: {
  network: NetworkId;
  onNetwork: (next: NetworkId) => void;
}) => {
  const [toolId, setToolId] = useState(readToolId);
  const ids = listPackagedToolIds();
  const Page = toolId ? getToolPage(toolId) : null;
  const meta = toolId ? TOOL_META[toolId] : null;

  useEffect(() => {
    const onPop = () => setToolId(readToolId());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (id: string) => {
    const path = id ? `/${id}` : "/";
    window.history.pushState({}, "", path);
    setToolId(id);
  };

  return (
    <div className="pg">
      <header className="pg__top">
        <div className="pg__top-inner">
          <a
            className="pg__brand"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go("");
            }}
          >
            <span className="pg__mark" aria-hidden="true">
              S
            </span>
            <span className="pg__brand-text">
              <strong>sol-tools</strong>
              <em>Playground</em>
            </span>
          </a>

          {toolId ? (
            <nav className="pg__crumb" aria-label="当前位置">
              <button type="button" onClick={() => go("")}>
                工具
              </button>
              <span aria-hidden="true">/</span>
              <strong>{meta?.name ?? toolId}</strong>
            </nav>
          ) : (
            <p className="pg__top-note">本地独立预览，不依赖 solskills.com</p>
          )}

          <div className="pg__controls">
            <div className="pg__seg" role="group" aria-label="网络">
              <button
                type="button"
                aria-pressed={network === "devnet"}
                onClick={() => onNetwork("devnet")}
              >
                Devnet
              </button>
              <button
                type="button"
                aria-pressed={network === "mainnet-beta"}
                onClick={() => onNetwork("mainnet-beta")}
              >
                Mainnet
              </button>
            </div>
            <WalletButton />
          </div>
        </div>
      </header>

      <main className="pg__main">
        {!toolId ? (
          <>
            <div className="pg__hero">
              <h1>选择一个工具</h1>
              <p>每个页面单独打开，用来验证 packages 里的独立工具。</p>
            </div>
            <div className="pg__list">
              {ids.map((id) => {
                const item = TOOL_META[id];
                return (
                  <a
                    key={id}
                    className="pg__item"
                    href={`/${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      go(id);
                    }}
                  >
                    <span className="pg__item-main">
                      <strong>{item?.name ?? id}</strong>
                      <em>{item?.hint ?? id}</em>
                    </span>
                    <span className="pg__item-path">packages/{id}</span>
                  </a>
                );
              })}
            </div>
          </>
        ) : Page ? (
          <section className="pg__stage">
            <div className="pg__stage-head">
              <div>
                <h1>{meta?.name ?? toolId}</h1>
                <p>{toolId}</p>
              </div>
              <button type="button" className="pg__back" onClick={() => go("")}>
                返回列表
              </button>
            </div>
            <Page toolId={toolId} />
          </section>
        ) : (
          <p className="pg__missing">未找到工具页 {toolId}</p>
        )}
      </main>
    </div>
  );
};

export const App = () => {
  const [network, setNetwork] = useState<NetworkId>("devnet");
  const endpoint = useMemo(
    () =>
      network === "devnet"
        ? clusterApiUrl(WalletAdapterNetwork.Devnet)
        : clusterApiUrl(WalletAdapterNetwork.Mainnet),
    [network]
  );
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter({
        network:
          network === "devnet"
            ? WalletAdapterNetwork.Devnet
            : WalletAdapterNetwork.Mainnet,
      }),
    ],
    [network]
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <Shell network={network} onNetwork={setNetwork} />
      </WalletProvider>
    </ConnectionProvider>
  );
};
