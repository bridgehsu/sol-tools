"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useWallet } from "@solana/wallet-adapter-react";

/** 内置连接逻辑：优先 Phantom，select 生效后再 connect；宿主未提供连接入口时使用 */
export const useConnectWallet = () => {
  const { wallets, wallet, select, connect, connected, connecting } = useWallet();
  const pendingRef = useRef(false);

  useEffect(() => {
    if (!pendingRef.current || !wallet || connected || connecting) return;
    pendingRef.current = false;
    void connect().catch(() => undefined);
  }, [wallet, connected, connecting, connect]);

  return useCallback(() => {
    const preferred = wallets.find((w) => w.adapter.name === "Phantom") ?? wallets[0];
    if (!preferred) return;
    if (wallet?.adapter.name === preferred.adapter.name) {
      void connect().catch(() => undefined);
      return;
    }
    pendingRef.current = true;
    select(preferred.adapter.name);
  }, [wallets, wallet, select, connect]);
};

type ToolHost = {
  connect: (() => void) | null;
  overlayInsetTop: number;
};

const DEFAULT_INSET = 8;

const ToolHostContext = createContext<ToolHost>({ connect: null, overlayInsetTop: DEFAULT_INSET });

/** 宿主（如 solskills.com）的能力注入：连接钱包入口、浮层顶部避让高度；由 registry 包装层注入 */
export const ToolHostProvider = ({
  onConnectWallet,
  overlayInsetTop,
  children,
}: {
  onConnectWallet?: () => void;
  overlayInsetTop?: number;
  children: ReactNode;
}) => {
  const value = useMemo(
    () => ({ connect: onConnectWallet ?? null, overlayInsetTop: overlayInsetTop ?? DEFAULT_INSET }),
    [onConnectWallet, overlayInsetTop],
  );
  return <ToolHostContext.Provider value={value}>{children}</ToolHostContext.Provider>;
};

/** 宿主传了连接入口就用宿主的（如商店钱包弹窗），否则用内置逻辑 */
export const useHostConnect = () => {
  const { connect } = useContext(ToolHostContext);
  const fallback = useConnectWallet();
  return connect ?? fallback;
};

/** 浮层（提示气泡等）与视口的避让距离，顶部让出宿主吸顶头部 */
export const useOverlayPadding = () => {
  const { overlayInsetTop } = useContext(ToolHostContext);
  return { top: overlayInsetTop, right: DEFAULT_INSET, bottom: DEFAULT_INSET, left: DEFAULT_INSET };
};
