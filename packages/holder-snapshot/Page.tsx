"use client";

import { useState, type FormEvent } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { Download, ListPlus } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { snapshotHolders, type Snapshot } from "./chain";
import { messages } from "./messages";
import { formatAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT, type Translate } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Button } from "../../src/shadcn/button";
import { Skeleton } from "../../src/shadcn/skeleton";
import { AddressLink, DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { downloadText } from "../../src/ui/download";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Notice } from "../../src/ui/notice";

const TABLE_LIMIT = 100;

export const HolderSnapshotPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [mintAddress, setMintAddress] = useState("");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const mintState = useMint(mintAddress);
  const mint = mintState.mint;

  const load = async (e: FormEvent) => {
    e.preventDefault();
    if (!mint || loading) return;
    setLoading(true);
    setError(null);
    setSnapshot(null);
    try {
      setSnapshot(await snapshotHolders(connection, mint));
    } catch (err) {
      setError(errorText(err) === "rpcUnsupported" ? t("rpcUnsupported") : errorText(err) || t("failed"));
    } finally {
      setLoading(false);
    }
  };

  const decimals = mint?.decimals ?? 0;
  const top10 = snapshot?.holders.slice(0, 10).reduce((sum, h) => sum + h.percent, 0) ?? 0;

  const copyList = async () => {
    if (!snapshot) return;
    try {
      await navigator.clipboard.writeText(
        snapshot.holders.map((h) => `${h.owner},${formatAmount(h.amount, decimals)}`).join("\n"),
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void load(e)}
      className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-4"
      data-tool-id="holder-snapshot"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="min-w-0 flex-1">
          <MintField id="hs-mint" value={mintAddress} onChange={setMintAddress} state={mintState} label={t("mintLabel")} />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={!mint || loading} className="sm:w-32">
            {loading ? <Skeleton className="size-4" /> : null}
            {loading ? t("loading") : t("load")}
          </Button>
        </div>
      </div>

      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {error}
        </Feedback>
      ) : null}

      {loading && !snapshot ? (
        <div className="grid gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : null}

      {snapshot ? (
        snapshot.holders.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <div className="grid gap-4">
            <DetailList className="rounded-lg border px-4 py-2 text-sm">
              <DetailRow label={t("holders")}>{snapshot.holders.length}</DetailRow>
              <DetailRow label={t("accounts")}>{snapshot.totalAccounts}</DetailRow>
              <DetailRow label={t("top10")}>{top10.toFixed(2)}%</DetailRow>
            </DetailList>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadText(snapshot.csv, `holders-${mintAddress.slice(0, 8)}.csv`, "text/csv")}
              >
                <Download aria-hidden="true" />
                {t("exportCsv")}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => void copyList()}>
                <ListPlus aria-hidden="true" />
                {copied ? t("copiedList") : t("copyList")}
              </Button>
            </div>
            <Notice tone="info">{t("csvNote")}</Notice>
            <div className="overflow-hidden rounded-xl border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">{t("owner")}</th>
                    <th className="px-3 py-2 text-right font-medium">{t("amount")}</th>
                    <th className="px-3 py-2 text-right font-medium">{t("share")}</th>
                    <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">{t("accountsCol")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {snapshot.holders.slice(0, TABLE_LIMIT).map((holder) => (
                    <tr key={holder.owner} className="hover:bg-foreground/[0.02]">
                      <td className="px-3 py-2">
                        <AddressLink endpoint={connection.rpcEndpoint} id={holder.owner} />
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatAmount(holder.amount, decimals, true)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{holder.percent}%</td>
                      <td className="hidden px-3 py-2 text-right tabular-nums text-muted-foreground sm:table-cell">
                        {holder.accounts}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {snapshot.holders.length > TABLE_LIMIT ? (
                <p className="border-t px-3 py-2 text-xs text-muted-foreground">
                  {t("holders", {}) /* keep type happy */}… {snapshot.holders.length - TABLE_LIMIT}
                </p>
              ) : null}
            </div>
          </div>
        )
      ) : null}
    </form>
  );
};
