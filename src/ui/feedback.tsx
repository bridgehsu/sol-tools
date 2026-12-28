"use client";

import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, ExternalLink, X } from "lucide-react";
import { defineMessages, useT } from "../i18n";
import { Alert, AlertDescription } from "../shadcn/alert";
import { cn } from "../shadcn/cn";
import type { ExplorerLink } from "./explorer";

const messages = defineMessages({
  en: { dismiss: "Dismiss" },
  zh: { dismiss: "关闭提示" },
});

type FeedbackProps = {
  tone: "success" | "error";
  children: ReactNode;
  /** 结果相关的浏览器链接（交易签名、Mint 等），以短 id 展示 */
  links?: ExplorerLink[];
  onDismiss?: () => void;
  className?: string;
};

/** 操作结果提示：成功 / 失败图标 + 文案 + 可点击的浏览器链接，可手动关闭 */
export const Feedback = ({ tone, children, links, onDismiss, className }: FeedbackProps) => {
  const t = useT(messages);
  const Icon = tone === "success" ? CircleCheck : CircleAlert;

  return (
    <Alert
      variant={tone === "error" ? "destructive" : "default"}
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        onDismiss && "pr-10",
        tone === "success" && "border-primary/30 [&>svg]:text-primary",
        className,
      )}
    >
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("dismiss")}
          className="absolute right-2 top-2.5 grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      ) : null}
      <Icon aria-hidden="true" className="size-4" />
      <AlertDescription className="break-words">
        {children}
        {links && links.length > 0 ? (
          <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-primary underline-offset-4 hover:underline"
              >
                {link.label}
                <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            ))}
          </span>
        ) : null}
      </AlertDescription>
    </Alert>
  );
};
