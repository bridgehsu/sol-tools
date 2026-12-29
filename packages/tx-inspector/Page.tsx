"use client";

import { useState, type FormEvent } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { ChevronDown, Play, SearchX } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { decodeTxBytes, parseTransaction, simulateTx, type ParsedTx } from "./chain";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Button } from "../../src/shadcn/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/shadcn/collapsible";
import { Skeleton } from "../../src/shadcn/skeleton";
import { Spinner } from "../../src/shadcn/spinner";
import { Textarea } from "../../src/shadcn/textarea";
import { AddressLink, DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { Notice } from "../../src/ui/notice";

type SimState =
  | { status: "idle" }
  | { status: "running" }
  | { status: "done"; logs: string[]; units: number | null; error: string | null };

export const TxInspectorPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [text, setText] = useState("");
  const [tx, setTx] = useState<ParsedTx | null>(null);
  const [decoding, setDecoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sim, setSim] = useState<SimState>({ status: "idle" });

  const decode = async (e: FormEvent) => {
    e.preventDefault();
    const input = text.trim();
    if (!input || decoding) return;
    setDecoding(true);
    setError(null);
    setTx(null);
    setSim({ status: "idle" });
    try {
      const parsed = parseTransaction(connection, input);
      if (!parsed) {
        setError(t("failed"));
        return;
      }
      setTx(parsed);
    } catch (err) {
      setError(errorText(err) || t("failed"));
    } finally {
      setDecoding(false);
    }
  };

  const simulate = async () => {
    if (!text.trim()) return;
    setSim({ status: "running" });
    try {
      const bytes = decodeTxBytes(text);
      if (!bytes) {
        setSim({ status: "done", logs: [], units: null, error: t("failed") });
        return;
      }
      const result = await simulateTx(connection, bytes);
      setSim({ status: "done", ...result });
    } catch (err) {
      setSim({ status: "done", logs: [], units: null, error: errorText(err) });
    }
  };

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-4" data-tool-id="tx-inspector">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <form noValidate onSubmit={(e) => void decode(e)} className="grid gap-2">
        <Textarea
          rows={5}
          spellCheck={false}
          placeholder={t("placeholder")}
          className="font-mono text-[13px] leading-relaxed"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setTx(null);
            setError(null);
            setSim({ status: "idle" });
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!text.trim() || decoding}>
            {decoding ? <Spinner /> : null}
            {decoding ? t("decoding") : t("decode")}
          </Button>
          {tx ? (
            <Button type="button" variant="outline" onClick={() => void simulate()} disabled={sim.status === "running"}>
              {sim.status === "running" ? <Spinner /> : <Play aria-hidden="true" />}
              {sim.status === "running" ? t("simulating") : t("simRun")}
            </Button>
          ) : null}
        </div>
      </form>

      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {error}
        </Feedback>
      ) : null}

      {decoding && !tx ? <Skeleton className="h-48 w-full rounded-xl" aria-busy="true" /> : null}

      {tx ? (
        <div className="grid gap-4">
          <section className="grid gap-1 rounded-xl border p-4">
            <DetailList>
              <DetailRow label={t("version")}>
                <Badge variant="outline">{tx.version === "legacy" ? "legacy" : `v${tx.version}`}</Badge>
              </DetailRow>
              <DetailRow label={t("payer")}>
                <AddressLink endpoint={connection.rpcEndpoint} id={tx.payer} />
              </DetailRow>
              <DetailRow label={t("fee")}>{tx.fee} lamports</DetailRow>
              <DetailRow label={t("signatures")}>{tx.signatures}</DetailRow>
              <DetailRow label={t("blockhash")}>
                <span className="font-mono text-xs">{tx.recentBlockhash.slice(0, 8)}…{tx.recentBlockhash.slice(-6)}</span>
              </DetailRow>
            </DetailList>
          </section>

          {tx.loadedTables > 0 ? <Notice tone="info">{t("altNote")}</Notice> : null}

          <section className="grid gap-2">
            <h3 className="text-sm font-semibold">{t("instructions")} ({tx.instructions.length})</h3>
            <ol className="grid gap-2">
              {tx.instructions.map((ix, i) => (
                <li key={i} className="rounded-lg border bg-card p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {ix.programLabel}
                    </Badge>
                    {ix.detail ? <span className="text-sm font-medium">{ix.detail}</span> : null}
                  </div>
                  <Collapsible>
                    <CollapsibleTrigger className="group mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
                      <ChevronDown aria-hidden="true" className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
                      {t("ixAccounts")} ({ix.accounts.length})
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="mt-1.5 grid gap-0.5">
                        {ix.accounts.map((account, j) => (
                          <div key={j} className="break-all font-mono text-xs text-muted-foreground">
                            {account}
                          </div>
                        ))}
                        {ix.dataHex ? (
                          <div className="mt-1 break-all font-mono text-[10px] text-muted-foreground/70">
                            data: {ix.dataHex}
                          </div>
                        ) : null}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                </li>
              ))}
            </ol>
          </section>

          {sim.status !== "idle" ? (
            <section className="grid gap-2 rounded-xl border p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">{t("simTitle")}</h3>
                {sim.status === "done" ? (
                  sim.error ? (
                    <Badge variant="destructive">{t("simError")}</Badge>
                  ) : (
                    <Badge variant="secondary">{t("simOk")}</Badge>
                  )
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">{t("simNote")}</p>
              {sim.status === "running" ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner className="size-3.5" />
                  {t("simulating")}
                </div>
              ) : sim.status === "done" ? (
                <>
                  {sim.units !== null ? (
                    <p className="text-sm tabular-nums">
                      {t("units")}: <span className="font-semibold">{sim.units.toLocaleString("en-US")}</span>
                    </p>
                  ) : null}
                  {sim.error ? (
                    <Feedback tone="error">{sim.error}</Feedback>
                  ) : null}
                  <Collapsible>
                    <CollapsibleTrigger className="group inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
                      <ChevronDown aria-hidden="true" className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
                      {t("logs")} ({sim.logs.length})
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <pre className="mt-1.5 max-h-64 overflow-auto rounded-md bg-muted p-2 font-mono text-[11px] leading-relaxed">
                        {sim.logs.length > 0 ? sim.logs.join("\n") : t("noLogs")}
                      </pre>
                    </CollapsibleContent>
                  </Collapsible>
                </>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
