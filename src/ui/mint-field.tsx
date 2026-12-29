"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { parseAddress } from "../chain/address";
import { formatAmount } from "../chain/amount";
import { errorText } from "../chain/errors";
import { MintError, fetchMint, type MintErrorCode, type MintInfo } from "../chain/mint";
import { defineMessages, useT } from "../i18n";
import { cn } from "../shadcn/cn";
import { Input } from "../shadcn/input";
import { Field, fieldError } from "./field";

const messages = defineMessages({
  en: {
    label: "Token mint",
    placeholder: "Token mint address",
    loading: "Loading token…",
    summary: "{program} · {decimals} decimals · supply {supply}",
    failed: "Could not load the token",
    invalidMint: "Not a valid mint address",
    mintNotFound: "Mint account not found on this network",
    notMint: "This address is not a token mint",
  },
  zh: {
    label: "Token Mint",
    placeholder: "Token 的 Mint 地址",
    loading: "正在读取 Token…",
    summary: "{program} · 精度 {decimals} · 供应量 {supply}",
    failed: "读取 Token 失败",
    invalidMint: "不是有效的 Mint 地址",
    mintNotFound: "当前网络上找不到该 Mint 账户",
    notMint: "该地址不是 Token Mint",
  },
});

export type MintState = {
  mint: MintInfo | null;
  loading: boolean;
  /** 错误码（可翻译）或 RPC 返回的原始错误文本 */
  error: { code: MintErrorCode } | { text: string } | null;
  /** 重新读取链上数据（如交易确认后刷新供应量、权限） */
  reload: () => void;
};

/** 输入合法地址后自动读取 Mint；地址变化时丢弃过期结果 */
export const useMint = (value: string): MintState => {
  const { connection } = useConnection();
  const [state, setState] = useState<Omit<MintState, "reload">>({ mint: null, loading: false, error: null });
  const [nonce, setNonce] = useState(0);
  const address = value.trim();

  useEffect(() => {
    if (!address) {
      setState({ mint: null, loading: false, error: null });
      return;
    }
    if (!parseAddress(address)) {
      // 还没输完时不报错，长度够了仍非法才提示
      setState({ mint: null, loading: false, error: address.length >= 32 ? { code: "invalidMint" } : null });
      return;
    }
    let cancelled = false;
    setState((prev) => ({ mint: prev.mint?.address.toBase58() === address ? prev.mint : null, loading: true, error: null }));
    fetchMint(connection, address)
      .then((mint) => !cancelled && setState({ mint, loading: false, error: null }))
      .catch((err: unknown) => {
        if (cancelled) return;
        const error = err instanceof MintError ? { code: err.code } : { text: errorText(err) };
        setState({ mint: null, loading: false, error });
      });
    return () => {
      cancelled = true;
    };
  }, [connection, address, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
};

type MintFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  state: MintState;
  label?: ReactNode;
  aside?: ReactNode;
  disabled?: boolean;
};

/** Mint 地址输入框：下方显示读取状态、错误或 Token 概要 */
export const MintField = ({ id, value, onChange, state, label, aside, disabled }: MintFieldProps) => {
  const t = useT(messages);
  const { mint, loading, error } = state;
  const message = error
    ? "code" in error
      ? t(error.code)
      : error.text || t("failed")
    : loading && !mint
      ? t("loading")
      : mint
        ? t("summary", {
            program: mint.isToken2022 ? "Token-2022" : "SPL Token",
            decimals: mint.decimals,
            supply: formatAmount(mint.supply, mint.decimals, true),
          })
        : undefined;

  return (
    <Field id={id} label={label ?? t("label")} aside={aside} invalid={error !== null} message={message}>
      <Input
        id={id}
        value={value}
        placeholder={t("placeholder")}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        aria-invalid={error !== null || undefined}
        aria-describedby={message ? `${id}-msg` : undefined}
        className={cn("font-mono text-[13px]", error && fieldError)}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
};
