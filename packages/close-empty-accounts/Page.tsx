"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  buildCloseTransactions,
  lamportsToSol,
  listEmptyAccounts,
  type EmptyAccount,
} from "./chain";
import { messages } from "./messages";
import { useT } from "../../src/i18n";
import { Spinner } from "../../src/shadcn/spinner";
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

const accountId = (row: EmptyAccount) => row.account.toBase58();

export const CloseEmptyAccountsPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [rows, setRows] = useState<EmptyAccount[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(false);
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
      setRows(await listEmptyAccounts(connection, wallet.publicKey));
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

  const closeRows = async (targets: EmptyAccount[]) => {
    if (!wallet.publicKey || !wallet.sendTransaction) return;
    if (targets.length === 0) {
      setError(t("selectFirst"));
      return;
    }
    const txs = buildCloseTransactions(wallet.publicKey, targets);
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
      const reclaimed = targets.reduce((sum, r) => sum + r.lamports, 0);
      setResult({
        text: t("closedOk", { count: targets.length, sol: lamportsToSol(reclaimed) }),
        links: txLinks(connection.rpcEndpoint, sigs),
      });
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setProgress(null);
    }
  };

  const selectedRows = rows.filter((r) => selected.includes(accountId(r)));
  const reclaim = selectedRows.reduce((sum, r) => sum + r.lamports, 0);
  const busyLabel =
    progress && progress.total > 1 ? t("sending", { ...progress }) : t("closing");

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="close-empty-accounts">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="flex flex-wrap items-center gap-2">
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
          disabled={working || selectedRows.length === 0}
          onClick={() => void closeRows(selectedRows)}
        >
          {working ? <Spinner /> : null}
          {working ? busyLabel : t("closeSelected", { count: selectedRows.length })}
        </WalletActionButton>
        <WalletActionButton
          variant="outline"
          disabled={working || rows.length === 0}
          onClick={() => void closeRows(rows)}
        >
          {t("closeAll")}
        </WalletActionButton>
        {selectedRows.length > 0 ? (
          <span className="text-sm text-muted-foreground">
            {t("reclaim", { sol: lamportsToSol(reclaim) })}
          </span>
        ) : null}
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
          getId={accountId}
          selected={selected}
          onSelectedChange={setSelected}
          loading={loading}
          disabled={working}
          empty={t("empty")}
          renderItem={(row) => (
            <>
              <div className="break-all font-mono text-xs">{row.mint}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {shortId(accountId(row))} · {lamportsToSol(row.lamports)} SOL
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
    </div>
  );
};
