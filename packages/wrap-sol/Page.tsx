"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { RefreshCw } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { FEE_RESERVE, buildUnwrapTx, buildWrapTx, fetchBalances, type Balances } from "./chain";
import { messages } from "./messages";
import { formatSol, parseAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../../src/shadcn/input-group";
import { Label } from "../../src/shadcn/label";
import { Skeleton } from "../../src/shadcn/skeleton";
import { Spinner } from "../../src/shadcn/spinner";
import { ConnectPrompt } from "../../src/ui/connect-prompt";
import { txLinks } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Field } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";
import { Segmented } from "../../src/ui/segmented";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type Direction = "wrap" | "unwrap";

const BalanceCard = ({ label, value }: { label: string; value: bigint | null }) => (
  <div className="grid gap-1 rounded-lg border bg-card p-3">
    <span className="text-xs text-muted-foreground">{label}</span>
    {value === null ? (
      <Skeleton className="h-7 w-24" />
    ) : (
      <span className="break-all text-xl font-semibold tabular-nums tracking-tight">{formatSol(value, true)}</span>
    )}
  </div>
);

export const WrapSolPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [direction, setDirection] = useState<Direction>("wrap");
  const [amount, setAmount] = useState("");
  const [balances, setBalances] = useState<Balances | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const owner = wallet.publicKey;

  const refresh = useCallback(async () => {
    if (!owner) {
      setBalances(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      setBalances(await fetchBalances(connection, owner));
    } catch (err) {
      setLoadError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [connection, owner]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const lamports = parseAmount(amount, 9);
  const maxWrap = balances && balances.sol > FEE_RESERVE ? balances.sol - FEE_RESERVE : 0n;
  const tooLarge = balances !== null && lamports !== null && lamports > maxWrap;
  const amountError = amount.trim() !== "" && (lamports === null || tooLarge);
  const amountMessage = tooLarge
    ? t("amountTooLarge", { reserve: formatSol(FEE_RESERVE), max: formatSol(maxWrap) })
    : amountError
      ? t("amountInvalid")
      : undefined;

  const canSubmit =
    direction === "wrap" ? lamports !== null && !tooLarge : balances !== null && balances.hasWsolAccount;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!owner || !canSubmit) return;
    void runner.run(async (send) => {
      if (direction === "wrap" && lamports !== null) {
        const sigs = await send([buildWrapTx(owner, lamports)]);
        setAmount("");
        await refresh();
        return { text: t("wrappedOk", { amount: formatSol(lamports, true) }), links: txLinks(connection.rpcEndpoint, sigs) };
      }
      const unwrapped = balances?.wsol ?? 0n;
      const sigs = await send([buildUnwrapTx(owner)]);
      await refresh();
      return { text: t("unwrappedOk", { amount: formatSol(unwrapped, true) }), links: txLinks(connection.rpcEndpoint, sigs) };
    });
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="wrap-sol"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      {!wallet.connected ? (
        <ConnectPrompt description={t("connectToView")} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-stretch gap-2">
          <BalanceCard label={t("balanceSol")} value={balances?.sol ?? null} />
          <BalanceCard label={t("balanceWsol")} value={balances?.wsol ?? null} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-auto"
            aria-label={t("refresh")}
            disabled={loading || runner.working}
            onClick={() => void refresh()}
          >
            {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
          </Button>
        </div>
      )}
      {loadError !== null ? (
        <Feedback tone="error" onDismiss={() => setLoadError(null)}>
          {loadError || t("loadFailed")}
        </Feedback>
      ) : null}

      <div className="grid gap-1.5">
        <Label>{t("direction")}</Label>
        <Segmented
          value={direction}
          onChange={setDirection}
          ariaLabel={t("direction")}
          disabled={runner.working}
          options={[
            { value: "wrap", label: t("wrap") },
            { value: "unwrap", label: t("unwrap") },
          ]}
        />
      </div>

      {direction === "wrap" ? (
        <Field id="ws-amount" label={t("amount")} invalid={amountError} message={amountMessage}>
          <InputGroup className={cn(amountError && "border-destructive")}>
            <InputGroupInput
              id="ws-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              disabled={runner.working}
              aria-invalid={amountError || undefined}
              aria-describedby={amountMessage ? "ws-amount-msg" : undefined}
              className="tabular-nums"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <InputGroupAddon align="inline-end" className="font-mono text-xs">
              SOL
              <InputGroupButton
                disabled={maxWrap === 0n || runner.working}
                onClick={() => setAmount(formatSol(maxWrap))}
              >
                {t("max")}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
      ) : balances && !balances.hasWsolAccount ? (
        <Notice tone="info">{t("unwrapEmpty")}</Notice>
      ) : (
        <Notice tone="info">{t("unwrapNote", { amount: balances ? formatSol(balances.wsol, true) : "—" })}</Notice>
      )}

      <WalletActionButton
        type="submit"
        hint={t("needsWallet")}
        disabled={runner.working || (wallet.connected && !canSubmit)}
      >
        {runner.working ? <Spinner /> : null}
        {runner.working ? t("working") : t(direction === "wrap" ? "wrapAction" : "unwrapAction")}
      </WalletActionButton>
      <TxFeedback runner={runner} />
    </form>
  );
};
