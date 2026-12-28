"use client";

import type { ReactNode } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Wallet } from "lucide-react";
import { defineMessages, useT } from "../i18n";
import { Button } from "../shadcn/button";
import { cn } from "../shadcn/cn";
import { Spinner } from "../shadcn/spinner";
import { useHostConnect } from "./connect-wallet";

const messages = defineMessages({
  en: { connect: "Connect wallet", connecting: "Connecting…" },
  zh: { connect: "连接钱包", connecting: "连接中…" },
});

type ConnectPromptProps = {
  /** 连接后能看到 / 能做什么，如「连接钱包后查看你的持仓」 */
  description: ReactNode;
  className?: string;
};

/** 内容区的连接钱包空状态：页面上的主连接入口，按钮旁的提示气泡只作兜底 */
export const ConnectPrompt = ({ description, className }: ConnectPromptProps) => {
  const { connecting } = useWallet();
  const connect = useHostConnect();
  const t = useT(messages);

  return (
    <div
      className={cn(
        "grid place-items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-8 text-center",
        className,
      )}
    >
      <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
        <Wallet aria-hidden="true" className="size-5" />
      </span>
      <p className="text-sm text-muted-foreground">{description}</p>
      <Button type="button" size="sm" disabled={connecting} onClick={connect}>
        {connecting ? <Spinner /> : null}
        {connecting ? t("connecting") : t("connect")}
      </Button>
    </div>
  );
};
