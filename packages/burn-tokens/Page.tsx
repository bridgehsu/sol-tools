"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  buildBurnTransactions,
  formatAmount,
  listHoldings,
  type TokenHolding,
} from "./chain";
import { messages } from "./messages";
import { useT } from "../../src/i18n";
import { Spinner } from "../../src/shadcn/spinner";
import { ConfirmDialog } from "../../src/ui/confirm-dialog";
import { ConnectPrompt } from "../../src/ui/connect-prompt";
import { explorerUrl, shortId, txLinks, type ExplorerLink } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { SelectList } from "../../src/ui/select-list";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

const errorText = (err: unknown): string => {
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return message;
    const named = err.name.trim();
    if (named && named !== "Error") return named;
  }
  return String(err).trim();
};

type Progress = { current: number; total: number };
type Result = { text: string; links: ExplorerLink[] };

const PREVIEW_LIMIT = 3;

const holdingId = (row: TokenHolding) => row.account.toBase58();

export const BurnTokensPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [rows, setRows] = useState<TokenHolding[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const working = progress !== null;

  const refresh = useCallback(async () => {
    if (!wallet.publicKey) {
      setRows([]);
      setSelected([]);
      setScanned(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setRows(await listHoldings(connection, wallet.publicKey));
      setSelected([]);
      setScanned(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [connection, wallet.publicKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const targets = rows.filter((r) => selected.includes(holdingId(r)));

  const burnSelected = async () => {
    if (!wallet.publicKey) return;
    if (targets.length === 0) {
      setError(t("selectFirst"));
      return;
    }
    const txs = buildBurnTransactions(wallet.publicKey, targets);
    setError(null);
    setResult(null);
    setProgress({ current: 1, total: txs.length });
    try {
      const sigs: string[] = [];
      for (const [index, tx] of txs.entries()) {
        setProgress({ current: index + 1, total: txs.length });
        const sig = await wallet.sendTransaction(tx, connection);
        await connection.confirmTransaction(sig, "confirmed");
        sigs.push(sig);
      }
      setResult({
        text: t("burnedOk", { count: targets.length }),
        links: txLinks(connection.rpcEndpoint, sigs),
      });
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setProgress(null);
    }
  };

  const busyLabel =
    progress && progress.total > 1 ? t("sending", { ...progress }) : t("burning");

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="burn-tokens">
      <div className="flex flex-wrap gap-2">
        <WalletActionButton
          variant="outline"
          hint={t("scanNeedsWallet")}
          onClick={() => void refresh()}
          disabled={loading || working}
        >
          {loading ? <Spinner /> : null}
          {loading ? t("scanning") : scanned ? t("rescan") : t("scan")}
        </WalletActionButton>
        <WalletActionButton
          variant={targets.length > 0 || working ? "destructive" : "outline"}
          disabled={working || targets.length === 0}
          onClick={() => setConfirming(true)}
        >
          {working ? <Spinner /> : null}
          {working ? busyLabel : t("burnSelected", { count: targets.length })}
        </WalletActionButton>
      </div>
      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {error || t("failed")}
        </Feedback>
      ) : null}
      {result ? (
        <Feedback tone="success" links={result.links} onDismiss={() => setResult(null)}>
          {result.text}
        </Feedback>
      ) : null}
      {!wallet.connected ? (
        <ConnectPrompt description={t("connectToList")} />
      ) : (
        <SelectList
          items={rows}
          getId={holdingId}
          selected={selected}
          onSelectedChange={setSelected}
          loading={loading}
          disabled={working}
          empty={t("empty")}
          renderItem={(row) => (
            <>
              <div className="break-all font-mono text-xs">{row.mint}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {t("balance", { amount: formatAmount(row.amount, row.decimals) })}
              </div>
            </>
          )}
          renderAside={(row) => (
            <a
              className="text-sm text-primary underline-offset-4 hover:underline"
              href={explorerUrl(connection.rpcEndpoint, "token", row.mint)}
              target="_blank"
              rel="noreferrer"
            >
              {t("view")}
            </a>
          )}
        />
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive
        title={t("confirmTitle", { count: targets.length })}
        description={
          <span className="grid gap-2">
            <span>{t("confirmDesc")}</span>
            <span className="grid gap-1 rounded-md border bg-muted/40 p-2 font-mono text-xs text-foreground">
              {targets.slice(0, PREVIEW_LIMIT).map((row) => (
                <span key={holdingId(row)} className="flex justify-between gap-3">
                  <span>{shortId(row.mint, 6, 6)}</span>
                  <span>{formatAmount(row.amount, row.decimals)}</span>
                </span>
              ))}
              {targets.length > PREVIEW_LIMIT ? (
                <span className="font-sans text-muted-foreground">
                  {t("confirmMore", { count: targets.length - PREVIEW_LIMIT })}
                </span>
              ) : null}
            </span>
          </span>
        }
        confirmText={t("confirmAction")}
        onConfirm={() => void burnSelected()}
      />
    </div>
  );
};
