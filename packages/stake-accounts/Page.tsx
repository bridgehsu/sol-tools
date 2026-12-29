"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  StakeError,
  buildDeactivateTx,
  buildWithdrawTx,
  listStakeAccounts,
  type StakeAccount,
  type StakeOverview,
  type StakeStatus,
} from "./chain";
import { messages } from "./messages";
import { formatSol } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Skeleton } from "../../src/shadcn/skeleton";
import { Spinner } from "../../src/shadcn/spinner";
import { ConfirmDialog } from "../../src/ui/confirm-dialog";
import { ConnectPrompt } from "../../src/ui/connect-prompt";
import { AddressLink } from "../../src/ui/detail-list";
import { shortId, txLinks } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

const STATUS: Record<StakeStatus, "statusInactive" | "statusActivating" | "statusActive" | "statusDeactivating"> = {
  inactive: "statusInactive",
  activating: "statusActivating",
  active: "statusActive",
  deactivating: "statusDeactivating",
};

const sol = (lamports: number) => formatSol(lamports, true);

const canWithdraw = (account: StakeAccount) => account.status === "inactive" && !account.locked;

export const StakeAccountsPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [overview, setOverview] = useState<StakeOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [unstaking, setUnstaking] = useState<StakeAccount | null>(null);
  const owner = wallet.publicKey;

  const refresh = useCallback(async () => {
    if (!owner) {
      setOverview(null);
      return;
    }
    setLoading(true);
    setScanError(null);
    try {
      setOverview(await listStakeAccounts(connection, owner));
    } catch (err) {
      setScanError(err instanceof StakeError ? t(err.code) : errorText(err));
    } finally {
      setLoading(false);
    }
  }, [connection, owner, t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const accounts = overview?.accounts ?? [];
  const hours = Math.max(1, Math.round(overview?.hoursToEpochEnd ?? 0));
  const withdrawable = accounts.filter(canWithdraw);
  const total = accounts.reduce((sum, account) => sum + account.lamports, 0);
  const withdrawableTotal = withdrawable.reduce((sum, account) => sum + account.lamports, 0);

  const withdraw = (targets: StakeAccount[], id: string) => {
    if (!owner || targets.length === 0) return;
    setActiveId(id);
    void runner
      .run(async (send) => {
        const sigs = await send(targets.map((account) => buildWithdrawTx(owner, account)));
        await refresh();
        return {
          text: t("withdrawnOk", {
            sol: sol(targets.reduce((sum, account) => sum + account.lamports, 0)),
            count: targets.length,
          }),
          links: txLinks(connection.rpcEndpoint, sigs),
        };
      })
      .finally(() => setActiveId(null));
  };

  const deactivate = (account: StakeAccount) => {
    if (!owner) return;
    const id = account.address.toBase58();
    setActiveId(id);
    void runner
      .run(async (send) => {
        const sigs = await send([buildDeactivateTx(owner, account)]);
        await refresh();
        return {
          text: t("deactivatedOk", { account: shortId(id, 6, 6), hours }),
          links: txLinks(connection.rpcEndpoint, sigs),
        };
      })
      .finally(() => setActiveId(null));
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="stake-accounts">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <WalletActionButton
          variant="outline"
          hint={t("scanNeedsWallet")}
          onClick={() => void refresh()}
          disabled={loading || runner.working}
        >
          {loading ? <Spinner /> : null}
          {loading ? t("scanning") : overview ? t("rescan") : t("scan")}
        </WalletActionButton>
        <WalletActionButton
          disabled={runner.working || withdrawable.length === 0}
          onClick={() => withdraw(withdrawable, "all")}
        >
          {activeId === "all" ? <Spinner /> : null}
          {activeId === "all"
            ? (runner.progressText ?? t("working"))
            : t("withdrawAll", { count: withdrawable.length })}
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
      ) : loading && !overview ? (
        <div className="grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[3.75rem] w-full" />
          ))}
        </div>
      ) : overview && accounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : overview ? (
        <>
          <dl className="grid grid-cols-2 divide-x rounded-lg border text-sm">
            <div className="grid gap-0.5 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t("totalStaked")}</dt>
              <dd className="font-semibold tabular-nums">{sol(total)} SOL</dd>
            </div>
            <div className="grid gap-0.5 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t("withdrawable")}</dt>
              <dd className="font-semibold tabular-nums">{sol(withdrawableTotal)} SOL</dd>
            </div>
          </dl>
          <div className="grid gap-2" aria-busy={loading || undefined}>
            {accounts.map((account) => {
              const id = account.address.toBase58();
              const busy = activeId === id;
              const staked = account.status === "active" || account.status === "activating";
              const blockedNote = account.locked
                ? t("lockedNote")
                : staked && !account.isStaker
                  ? t("notStaker")
                  : account.status === "deactivating"
                    ? t("cooldown", { hours })
                    : null;
              return (
                <div key={id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
                  <div className="grid min-w-0 flex-1 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold tabular-nums">{sol(account.lamports)} SOL</span>
                      <Badge
                        variant={account.status === "active" ? "secondary" : "outline"}
                        className="px-1.5 py-0 text-[10px]"
                      >
                        {t(STATUS[account.status])}
                      </Badge>
                      {account.locked ? (
                        <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                          {t("locked")}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      <AddressLink endpoint={connection.rpcEndpoint} id={id} />
                      <span>·</span>
                      <span>
                        {account.voter ? t("validator", { voter: shortId(account.voter) }) : t("notDelegated")}
                      </span>
                    </div>
                  </div>
                  {blockedNote ? (
                    <span className="text-xs text-muted-foreground">{blockedNote}</span>
                  ) : (
                    <WalletActionButton
                      size="sm"
                      variant={staked ? "outline" : "default"}
                      hintSide="left"
                      disabled={runner.working}
                      onClick={() => (staked ? setUnstaking(account) : withdraw([account], id))}
                    >
                      {busy ? <Spinner /> : null}
                      {busy ? t("working") : t(staked ? "deactivate" : "withdraw")}
                    </WalletActionButton>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={unstaking !== null}
        onOpenChange={(open) => !open && setUnstaking(null)}
        title={t("confirmTitle", { sol: unstaking ? sol(unstaking.lamports) : "" })}
        description={t("confirmDesc", { hours })}
        confirmText={t("confirmAction")}
        onConfirm={() => unstaking && deactivate(unstaking)}
      />
    </div>
  );
};
