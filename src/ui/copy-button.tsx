"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { defineMessages, useT } from "../i18n";
import { Button, type ButtonProps } from "../shadcn/button";

const messages = defineMessages({
  en: { copy: "Copy", copied: "Copied" },
  zh: { copy: "复制", copied: "已复制" },
});

type CopyButtonProps = Omit<ButtonProps, "value" | "onClick"> & {
  /** 要复制的文本；为空时按钮禁用 */
  value: string | null | undefined;
  /** 按钮文字，默认「复制」；传 null 只显示图标 */
  label?: ReactNode;
};

/** 复制到剪贴板的按钮，成功后短暂显示「已复制」 */
export const CopyButton = ({ value, label, disabled, variant = "outline", size = "sm", ...props }: CopyButtonProps) => {
  const t = useT(messages);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={disabled || !value}
      aria-label={label === null ? (copied ? t("copied") : t("copy")) : undefined}
      onClick={() => void copy()}
      {...props}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {label === null ? null : copied ? t("copied") : (label ?? t("copy"))}
    </Button>
  );
};
