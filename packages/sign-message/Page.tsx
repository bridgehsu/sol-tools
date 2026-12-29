"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  parseProofJson,
  toProofJson,
  toSignedMessage,
  verifySignedMessage,
  type SignedMessage,
} from "./sign";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Input } from "../../src/shadcn/input";
import { Label } from "../../src/shadcn/label";
import { Spinner } from "../../src/shadcn/spinner";
import { Textarea } from "../../src/shadcn/textarea";
import { AddressField } from "../../src/ui/address-field";
import { CopyButton } from "../../src/ui/copy-button";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { Field } from "../../src/ui/field";
import { Segmented } from "../../src/ui/segmented";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type Mode = "sign" | "verify";

export const SignMessagePage = (_props: ToolPageProps) => {
  const wallet = useWallet();
  const t = useT(messages);
  const [mode, setMode] = useState<Mode>("sign");
  const [message, setMessage] = useState("");
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState<SignedMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [check, setCheck] = useState<SignedMessage>({ address: "", message: "", signature: "" });

  const sign = async () => {
    if (!wallet.publicKey || message === "") return;
    if (!wallet.signMessage) {
      setError(t("unsupported"));
      return;
    }
    setSigning(true);
    setError(null);
    setSigned(null);
    try {
      const signature = await wallet.signMessage(new TextEncoder().encode(message));
      setSigned(toSignedMessage(wallet.publicKey.toBase58(), message, signature));
    } catch (err) {
      setError(errorText(err) || t("signFailed"));
    } finally {
      setSigning(false);
    }
  };

  const filled = check.address.trim() !== "" && check.message !== "" && check.signature.trim() !== "";
  const verdict = filled ? verifySignedMessage(check) : null;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="sign-message">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="grid gap-1.5">
        <Label>{t("mode")}</Label>
        <Segmented
          value={mode}
          onChange={setMode}
          ariaLabel={t("mode")}
          disabled={signing}
          options={[
            { value: "sign", label: t("modeSign") },
            { value: "verify", label: t("modeVerify") },
          ]}
        />
      </div>

      {mode === "sign" ? (
        <>
          <Field id="sg-message" label={t("message")}>
            <Textarea
              id="sg-message"
              rows={4}
              disabled={signing}
              placeholder={t("messagePlaceholder")}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSigned(null);
              }}
            />
          </Field>
          <WalletActionButton
            hint={t("signNeedsWallet")}
            disabled={signing || message === ""}
            onClick={() => void sign()}
          >
            {signing ? <Spinner /> : null}
            {signing ? t("signing") : t("sign")}
          </WalletActionButton>
          {error !== null ? (
            <Feedback tone="error" onDismiss={() => setError(null)}>
              {error}
            </Feedback>
          ) : null}
          {signed ? (
            <section className="grid gap-3 rounded-xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{t("signedTitle")}</span>
                <CopyButton value={toProofJson(signed)} label={t("copyProof")} variant="default" />
              </div>
              <DetailList>
                <DetailRow label={t("address")}>
                  <span className="break-all font-mono text-xs">{signed.address}</span>
                </DetailRow>
                <DetailRow label={t("signature")}>
                  <span className="break-all font-mono text-xs">{signed.signature}</span>
                </DetailRow>
              </DetailList>
              <p className="text-xs text-muted-foreground">{t("signedNote")}</p>
            </section>
          ) : null}
        </>
      ) : (
        <>
          <AddressField
            id="sg-signer"
            label={t("signer")}
            value={check.address}
            onChange={(address) => setCheck((prev) => ({ ...prev, address }))}
          />
          <Field id="sg-check-message" label={t("message")} message={t("verifyHint")}>
            <Textarea
              id="sg-check-message"
              rows={4}
              aria-describedby="sg-check-message-msg"
              value={check.message}
              onChange={(e) => {
                const value = e.target.value;
                // 粘贴的是整份凭证 JSON 时，自动拆分到三个字段
                setCheck((prev) => parseProofJson(value) ?? { ...prev, message: value });
              }}
            />
          </Field>
          <Field id="sg-signature" label={t("signature")}>
            <Input
              id="sg-signature"
              autoComplete="off"
              spellCheck={false}
              placeholder={t("signaturePlaceholder")}
              className="font-mono text-[13px]"
              value={check.signature}
              onChange={(e) => setCheck((prev) => ({ ...prev, signature: e.target.value }))}
            />
          </Field>
          {verdict === "valid" ? (
            <Feedback tone="success">{t("valid")}</Feedback>
          ) : verdict ? (
            <Feedback tone="error">{t(verdict)}</Feedback>
          ) : null}
        </>
      )}
    </div>
  );
};
