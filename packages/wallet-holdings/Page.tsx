"use client";

import { useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import { fetchHoldings, type Holdings } from "./chain";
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

export const WalletHoldingsPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Holdings | null>(null);
  const typed = value.trim() === "" ? wallet.publicKey : parseAddress(value);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed) return;
    setLoading(true);
    setError(null);
    setResult(null);
    void fetchHoldings(connection, typed)
      .then(setResult)
      .catch((err) => setError(errorText(err) || t("failed")))
      .finally(() => setLoading(false));
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="wallet-holdings">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <AddressField id="wh-addr" label={t("address")} value={value} onChange={setValue} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!typed || loading}>
          {loading ? <Spinner /> : null}
          {loading ? t("loading") : t("lookup")}
        </Button>
        {wallet.publicKey ? (
          <Button type="button" variant="outline" onClick={() => setValue(wallet.publicKey!.toBase58())}>
            {t("useConnected")}
          </Button>
        ) : null}
      </div>
      {error ? <Feedback tone="error">{error}</Feedback> : null}
      {result ? (
        <DetailList>
          <DetailRow label={t("sol")}>{formatSol(result.lamports, true)}</DetailRow>
          <DetailRow label={t("amount")}>{t("count", { count: result.tokens.length })}</DetailRow>
          {result.tokens.length === 0 ? <Notice tone="info">{t("empty")}</Notice> : null}
          {result.tokens.map((token) => (
            <DetailRow key={`${token.program}-${token.mint}`} label={token.program === "spl" ? t("spl") : t("token2022")}>
              <span className="grid gap-0.5">
                <span>{token.amount}</span>
                <AddressLink endpoint={connection.rpcEndpoint} id={token.mint} kind="token" />
              </span>
            </DetailRow>
          ))}
        </DetailList>
      ) : null}
    </form>
  );
};
