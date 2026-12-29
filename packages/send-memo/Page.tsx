"use client";

import { useRef, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { FileCheck2, Upload } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { MAX_MEMO_BYTES, buildMemoTx, fingerprintMemo, memoBytes, sha256Hex } from "./chain";
import { messages } from "./messages";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import { Label } from "../../src/shadcn/label";
import { Spinner } from "../../src/shadcn/spinner";
import { Textarea } from "../../src/shadcn/textarea";
import { CopyButton } from "../../src/ui/copy-button";
import { txLinks } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Field, fieldError } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";
import { Segmented } from "../../src/ui/segmented";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type Mode = "text" | "file";

export const SendMemoPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [hashing, setHashing] = useState(false);
  const [hashError, setHashError] = useState(false);

  const bytes = memoBytes(text.trim()).length;
  const tooLong = bytes > MAX_MEMO_BYTES;
  const memo = mode === "text" ? text.trim() : hash ? fingerprintMemo(hash) : "";
  const ready = memo !== "" && !(mode === "text" && tooLong);

  const pick = async (next: File | null) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!next) return;
    setFile(next);
    setHash(null);
    setHashError(false);
    setHashing(true);
    try {
      setHash(await sha256Hex(next));
    } catch {
      setHashError(true);
    } finally {
      setHashing(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!wallet.publicKey || !ready) return;
    const owner = wallet.publicKey;
    void runner.run(async (send) => {
      const sigs = await send([buildMemoTx(owner, memo)]);
      return { text: t("sentOk"), links: txLinks(connection.rpcEndpoint, sigs) };
    });
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="send-memo"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="grid gap-1.5">
        <Label>{t("mode")}</Label>
        <Segmented
          value={mode}
          onChange={setMode}
          ariaLabel={t("mode")}
          disabled={runner.working}
          options={[
            { value: "text", label: t("modeText") },
            { value: "file", label: t("modeFile") },
          ]}
        />
      </div>

      {mode === "text" ? (
        <>
          <Field
            id="sm-memo"
            label={t("memo")}
            invalid={tooLong}
            message={t(tooLong ? "tooLong" : "bytes", { bytes, max: MAX_MEMO_BYTES })}
          >
            <Textarea
              id="sm-memo"
              rows={4}
              disabled={runner.working}
              placeholder={t("memoPlaceholder")}
              aria-invalid={tooLong || undefined}
              aria-describedby="sm-memo-msg"
              className={cn(tooLong && fieldError)}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <Notice>{t("publicNote")}</Notice>
        </>
      ) : (
        <>
          <input
            ref={inputRef}
            className="hidden"
            type="file"
            onChange={(e) => void pick(e.target.files?.[0] ?? null)}
          />
          <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md border bg-muted/40 text-muted-foreground">
              {file ? <FileCheck2 aria-hidden="true" className="size-5" /> : <Upload aria-hidden="true" className="size-5" />}
            </span>
            <div className="min-w-0 flex-1 text-sm">
              {file ? <div className="truncate font-medium">{file.name}</div> : null}
              <div className="text-xs text-muted-foreground" aria-live="polite">
                {hashing ? t("hashing") : file ? `${file.size.toLocaleString("en-US")} B` : t("pickFile")}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={hashing || runner.working}
              onClick={() => inputRef.current?.click()}
            >
              {hashing ? <Spinner /> : null}
              {t(file ? "replaceFile" : "pickFile")}
            </Button>
          </div>
          {hash ? (
            <div className="grid gap-1.5">
              <Label>{t("fingerprint")}</Label>
              <div className="flex items-start gap-2">
                <code className="min-w-0 flex-1 break-all rounded-md bg-muted px-2 py-1.5 font-mono text-xs">
                  {hash}
                </code>
                <CopyButton value={hash} label={null} size="icon" className="size-8 shrink-0" />
              </div>
            </div>
          ) : null}
          {hashError ? (
            <Feedback tone="error" onDismiss={() => setHashError(false)}>
              {t("hashFailed")}
            </Feedback>
          ) : null}
          <Notice tone="info">{t("fileNote")}</Notice>
        </>
      )}

      <WalletActionButton
        type="submit"
        hint={t("sendNeedsWallet")}
        disabled={runner.working || !ready}
      >
        {runner.working ? <Spinner /> : null}
        {runner.working ? t("sending") : t("send")}
      </WalletActionButton>
      <TxFeedback runner={runner} />
    </form>
  );
};
