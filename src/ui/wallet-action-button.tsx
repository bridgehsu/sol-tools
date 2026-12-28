"use client";

import { forwardRef, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Wallet } from "lucide-react";
import { defineMessages, useT } from "../i18n";
import { Button, type ButtonProps } from "../shadcn/button";
import { Popover, PopoverAnchor, PopoverArrow, PopoverContent } from "../shadcn/popover";
import { Spinner } from "../shadcn/spinner";
import { useHostConnect, useOverlayPadding } from "./connect-wallet";

const messages = defineMessages({
  en: {
    title: "Wallet required",
    hint: "Connect your wallet to continue.",
    later: "Not now",
    connect: "Connect wallet",
    connecting: "Connecting…",
  },
  zh: {
    title: "需要连接钱包",
    hint: "连接钱包后即可继续操作。",
    later: "稍后",
    connect: "连接钱包",
    connecting: "连接中…",
  },
});

type WalletActionButtonProps = ButtonProps & {
  /** 业务说明，如「连接后即可创建 Token」；不传时用通用文案 */
  hint?: ReactNode;
  /** 覆盖宿主的连接入口（一般不用传） */
  onConnect?: () => void;
  /** 提示气泡优先出现的方向，空间不足时自动翻转 */
  hintSide?: "top" | "bottom" | "left" | "right";
};

/** 气泡箭头：只描两条斜边，上移 1px 盖住气泡边框，和气泡连成一体 */
const HintArrow = () => (
  <PopoverArrow asChild width={14} height={7}>
    <svg viewBox="0 0 14 7" className="block -translate-y-px overflow-visible">
      <path d="M0 0 L7 7 L14 0" className="fill-card stroke-border" />
    </svg>
  </PopoverArrow>
);

/**
 * 需要钱包的业务按钮：始终显示业务文字。
 * - disabled 永远生效（业务条件优先于钱包）；
 * - 钱包自动重连中按钮禁用并转圈，避免误报未连接；
 * - 未连接且可用时，点击在按钮旁弹出连接提示，每个按钮的提示相互独立。
 */
export const WalletActionButton = forwardRef<HTMLButtonElement, WalletActionButtonProps>(
  (
    { onClick, onConnect, hint, hintSide = "bottom", type = "button", disabled, children, ...props },
    ref,
  ) => {
    const { connected, connecting } = useWallet();
    const hostConnect = useHostConnect();
    const collisionPadding = useOverlayPadding();
    const t = useT(messages);
    const [open, setOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const connectRef = useRef<HTMLButtonElement>(null);
    const interactedOutside = useRef(false);
    const contentId = useId();
    const titleId = useId();

    const needsWallet = !connected && !connecting && !disabled;
    const showHint = open && needsWallet;

    const setRefs = (node: HTMLButtonElement | null) => {
      buttonRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (needsWallet) {
        e.preventDefault();
        setOpen(true);
        return;
      }
      onClick?.(e);
    };

    const connect = () => {
      setOpen(false);
      (onConnect ?? hostConnect)();
    };

    return (
      <Popover open={showHint} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <Button
            ref={setRefs}
            type={type}
            disabled={disabled || (connecting && !connected)}
            aria-haspopup={needsWallet ? "dialog" : undefined}
            aria-expanded={needsWallet ? showHint : undefined}
            aria-controls={showHint ? contentId : undefined}
            onClick={handleClick}
            {...props}
          >
            {connecting && !connected ? (
              <Spinner />
            ) : needsWallet ? (
              <Wallet aria-hidden="true" className="opacity-60" />
            ) : null}
            {children}
          </Button>
        </PopoverAnchor>
        <PopoverContent
          id={contentId}
          aria-labelledby={titleId}
          side={hintSide}
          align="center"
          sideOffset={8}
          collisionPadding={collisionPadding}
          className="w-auto max-w-[17.5rem] rounded-lg bg-card p-3 text-card-foreground shadow-lg"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            connectRef.current?.focus();
          }}
          onInteractOutside={() => {
            interactedOutside.current = true;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (!interactedOutside.current) buttonRef.current?.focus();
            interactedOutside.current = false;
          }}
        >
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Wallet aria-hidden="true" className="size-4" />
            </span>
            <div className="grid min-w-0 gap-0.5 pt-0.5">
              <p id={titleId} className="text-sm font-medium leading-5">
                {t("title")}
              </p>
              <p className="text-xs leading-5 text-muted-foreground">{hint ?? t("hint")}</p>
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {t("later")}
            </Button>
            <Button ref={connectRef} type="button" size="sm" onClick={connect}>
              {t("connect")}
            </Button>
          </div>
          <HintArrow />
        </PopoverContent>
      </Popover>
    );
  },
);
WalletActionButton.displayName = "WalletActionButton";
