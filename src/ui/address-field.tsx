"use client";

import { useState, type ReactNode } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { isValidAddress } from "../chain/address";
import { defineMessages, useT } from "../i18n";
import { cn } from "../shadcn/cn";
import { Input } from "../shadcn/input";
import { Field, fieldError } from "./field";
import { WalletActionButton } from "./wallet-action-button";

const messages = defineMessages({
  en: {
    placeholder: "Solana address",
    invalid: "Not a valid Solana address",
    useMyWallet: "Use my wallet",
    useMyWalletHint: "Connect your wallet to fill in its address.",
  },
  zh: {
    placeholder: "Solana 地址",
    invalid: "不是有效的 Solana 地址",
    useMyWallet: "使用当前钱包",
    useMyWalletHint: "连接钱包后即可一键填入地址。",
  },
});

type AddressFieldProps = {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** 合法时显示在输入框下方的说明 */
  hint?: ReactNode;
  /** 在标签右侧显示「使用当前钱包」 */
  withMyWallet?: boolean;
  disabled?: boolean;
};

/** 地址输入框：失焦或长度足够后校验 base58 地址，可一键填入当前钱包 */
export const AddressField = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  hint,
  withMyWallet,
  disabled,
}: AddressFieldProps) => {
  const wallet = useWallet();
  const t = useT(messages);
  const [touched, setTouched] = useState(false);
  const text = value.trim();
  const invalid = text !== "" && !isValidAddress(text) && (touched || text.length >= 32);
  const message = invalid ? t("invalid") : hint;

  return (
    <Field
      id={id}
      label={label}
      invalid={invalid}
      message={message}
      aside={
        withMyWallet ? (
          <WalletActionButton
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-primary hover:text-primary"
            hint={t("useMyWalletHint")}
            disabled={disabled}
            onClick={() => {
              if (!wallet.publicKey) return;
              onChange(wallet.publicKey.toBase58());
              setTouched(true);
            }}
          >
            {t("useMyWallet")}
          </WalletActionButton>
        ) : undefined
      }
    >
      <Input
        id={id}
        value={value}
        placeholder={placeholder ?? t("placeholder")}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? `${id}-msg` : undefined}
        className={cn("font-mono text-[13px]", invalid && fieldError)}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setTouched(true)}
      />
    </Field>
  );
};
