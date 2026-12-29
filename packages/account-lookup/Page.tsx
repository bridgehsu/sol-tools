"use client";

import { useState, type FormEvent } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import { lookupAccount, type AccountView } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { formatSol } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressField } from "../../src/ui/address-field";
import { AddressLink, DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { Notice } from "../../src/ui/notice";

export const AccountLookupPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AccountView | null>(null);
  const address = parseAddress(value);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!address) return;
    setLoading(true);
    setError(null);
    setResult(null);
    void lookupAccount(connection, address)
      .then(setResult)
      .catch((err) => setError(errorText(err) || t("failed")))
      .finally(() => setLoading(false));
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="account-lookup">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <AddressField id="al-addr" label={t("address")} value={value} onChange={setValue} />
      <Button type="submit" disabled={!address || loading}>
        {loading ? <Spinner /> : null}
        {loading ? t("looking") : t("lookup")}
      </Button>
      {error ? <Feedback tone="error">{error}</Feedback> : null}
      {result && !result.exists ? <Notice tone="info">{t("missing")}</Notice> : null}
      {result?.exists ? (
        <DetailList>
          <DetailRow label={t("balance")}>{formatSol(result.lamports, true)} SOL</DetailRow>
          <DetailRow label={t("owner")}>
            {result.owner ? <AddressLink endpoint={connection.rpcEndpoint} id={result.owner} kind="account" full /> : "—"}
          </DetailRow>
          <DetailRow label={t("executable")}>{result.executable ? t("yes") : t("no")}</DetailRow>
          <DetailRow label={t("kind")}>{result.parsedType ?? t("raw")}</DetailRow>
          {result.parsed ? (
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all py-2 text-xs text-muted-foreground">
              {result.parsed}
            </pre>
          ) : null}
        </DetailList>
      ) : null}
    </form>
  );
};
