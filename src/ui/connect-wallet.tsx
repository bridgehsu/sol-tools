"use client";

import { useCallback, useEffect, useRef } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Alert, AlertDescription } from "@/shadcn/alert";
import { Button, type ButtonProps } from "@/shadcn/button";
import { cn } from "@/shadcn/cn";
import { defineMessages, useT } from "@/i18n";

const messages = defineMessages({
  en: { connect: "Connect wallet", connecting: "Connecting…", connectFirst: "Connect your wallet first." },
  zh: { connect: "连接钱包", connecting: "连接中…", connectFirst: "请先连接钱包。" },
});

/** 内置连接逻辑：优先 Phantom，select 生效后再 connect；宿主未传 onConnect 时使用 */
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

type ConnectWalletButtonProps = Omit<ButtonProps, "onClick"> & {
  /** 宿主自带的连接入口（如商店的钱包选择弹窗） */
  onConnect?: () => void;
};

export const ConnectWalletButton = ({
  onConnect,
  disabled,
  children,
  ...props
}: ConnectWalletButtonProps) => {
  const { connecting } = useWallet();
  const fallback = useConnectWallet();
  const t = useT(messages);

  return (
    <Button
      type="button"
      size="sm"
      disabled={disabled || connecting}
      onClick={onConnect ?? fallback}
      {...props}
    >
      {connecting ? t("connecting") : (children ?? t("connect"))}
    </Button>
  );
};

type WalletNoticeProps = {
  onConnect?: () => void;
  className?: string;
};

/** 未连接钱包时的提示条 + 连接按钮；已连接时不渲染 */
export const WalletNotice = ({ onConnect, className }: WalletNoticeProps) => {
  const { connected } = useWallet();
  const t = useT(messages);
  if (connected) return null;

  return (
    <Alert className={cn("flex items-center justify-between gap-3", className)}>
      <AlertDescription>{t("connectFirst")}</AlertDescription>
      <ConnectWalletButton onConnect={onConnect} className="shrink-0" />
    </Alert>
  );
};
