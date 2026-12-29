"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import { buildRevokeTransactions, listDelegations, type Delegation } from "./chain";
import { messages } from "./messages";
import { U64_MAX, formatAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Spinner } from "../../src/shadcn/spinner";
import { ConnectPrompt } from "../../src/ui/connect-prompt";
import { explorerUrl, shortId, txLinks } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { SelectList } from "../../src/ui/select-list";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

const rowId = (row: Delegation) => row.account.toBase58();

export const RevokeDelegatesPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [rows, setRows] = useState<Delegation[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!wallet.publicKey) {
      setRows([]);
      setSelected([]);
      setScanned(false);
      return;
    }
    setLoading(true);
    setScanError(null);
    try {
      const next = await listDelegations(connection, wallet.publicKey);
      setRows(next);
      // 默认全选：授权一般都应该撤销
      setSelected(next.map(rowId));
      setScanned(true);
    } catch (err) {
      setScanError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [connection, wallet.publicKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const targets = rows.filter((row) => selected.includes(rowId(row)));

  const revoke = () => {
    if (!wallet.publicKey || targets.length === 0) return;
    const owner = wallet.publicKey;
    void runner.run(async (send) => {
      const sigs = await send(buildRevokeTransactions(owner, targets));
      await refresh();
      return { text: t("revokedOk", { count: targets.length }), links: txLinks(connection.rpcEndpoint, sigs) };
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="revoke-delegates">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="flex flex-wrap gap-2">
        <WalletActionButton
          variant="outline"
          hint={t("scanNeedsWallet")}
          onClick={() => void refresh()}
          disabled={loading || runner.working}
        >
          {loading ? <Spinner /> : null}
          {loading ? t("scanning") : scanned ? t("rescan") : t("scan")}
        </WalletActionButton>
        <WalletActionButton disabled={runner.working || targets.length === 0} onClick={revoke}>
          {runner.working ? <Spinner /> : null}
          {runner.working
            ? (runner.progressText ?? t("revoking"))
            : t("revokeSelected", { count: targets.length })}
        </WalletActionButton>
      </div>
      {scanError !== null ? (
        <Feedback tone="error" onDismiss={() => setScanError(null)}>
          {scanError || t("failed")}
        </Feedback>
      ) : null}
      <TxFeedback runner={runner} />
      {!wallet.connected ? (
        <ConnectPrompt description={t("connectToList")} />
      ) : (
        <SelectList
          items={rows}
          getId={rowId}
          selected={selected}
          onSelectedChange={setSelected}
          loading={loading}
          disabled={runner.working}
          empty={scanned ? t("empty") : null}
          renderItem={(row) => (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="break-all font-mono text-xs">{row.mint}</span>
                {row.balance > 0n ? (
                  <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                    {t("atRisk")}
                  </Badge>
                ) : null}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {t("delegate", { delegate: shortId(row.delegate, 6, 6) })} ·{" "}
                {t("allowance", {
                  amount: row.allowance === U64_MAX ? t("unlimited") : formatAmount(row.allowance, row.decimals, true),
                })}{" "}
                · {t("balance", { amount: formatAmount(row.balance, row.decimals, true) })}
              </div>
            </>
          )}
          renderAside={(row) => (
            <a
              className="text-sm text-primary underline-offset-4 hover:underline"
              href={explorerUrl(connection.rpcEndpoint, "account", row.delegate)}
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
