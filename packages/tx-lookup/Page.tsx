"use client";

import { useState, type FormEvent } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import { lookupTransaction, parseSignature, type TxLookup } from "./chain";
import { messages } from "./messages";
import { formatSol } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { Input } from "../../src/shadcn/input";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressLink, DetailList, DetailRow } from "../../src/ui/detail-list";
import { explorerUrl } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Field } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";

export const TxLookupPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [result, setResult] = useState<TxLookup | null>(null);
  const signature = parseSignature(value);
  const invalid = value.trim() !== "" && !signature;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!signature) return;
    setLoading(true);
    setError(null);
    setMissing(false);
    setResult(null);
    void lookupTransaction(connection, signature)
      .then((tx) => {
        if (!tx) setMissing(true);
        else setResult(tx);
      })
      .catch((err) => setError(errorText(err) || t("failed")))
      .finally(() => setLoading(false));
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="tx-lookup">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <Field id="txl-sig" label={t("signature")} invalid={invalid} message={invalid ? t("invalid") : undefined}>
        <Input
          id="txl-sig"
          autoComplete="off"
          spellCheck={false}
          placeholder={t("placeholder")}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
      <Button type="submit" disabled={!signature || loading}>
        {loading ? <Spinner /> : null}
        {loading ? t("looking") : t("lookup")}
      </Button>
      {error ? <Feedback tone="error">{error}</Feedback> : null}
      {missing ? <Notice tone="info">{t("missing")}</Notice> : null}
      {result ? (
        <DetailList>
          <DetailRow label={t("status")}>{result.err ? t("bad") : t("ok")}</DetailRow>
          <DetailRow label={t("slot")}>{result.slot}</DetailRow>
          <DetailRow label={t("time")}>
            {result.blockTime ? new Date(result.blockTime * 1000).toLocaleString() : t("unknownTime")}
          </DetailRow>
          <DetailRow label={t("fee")}>{formatSol(result.fee, true)} SOL</DetailRow>
          <DetailRow label={t("signers")}>
            <span className="grid gap-1">
              {result.signers.map((signer) => (
                <AddressLink key={signer} endpoint={connection.rpcEndpoint} id={signer} kind="account" />
              ))}
            </span>
          </DetailRow>
          {result.err ? <DetailRow label={t("bad")}>{result.err}</DetailRow> : null}
          <div className="py-2">
            <a className="text-sm underline" href={explorerUrl(connection.rpcEndpoint, "tx", result.signature)} target="_blank" rel="noreferrer">
              Solscan
            </a>
          </div>
          {result.logs.length > 0 ? (
            <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all py-2 text-xs text-muted-foreground">
              {result.logs.join("\n")}
            </pre>
          ) : null}
        </DetailList>
      ) : null}
    </form>
  );
};
