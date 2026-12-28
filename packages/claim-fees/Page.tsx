"use client";

import { useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Check, CircleCheck, ExternalLink, Search, X } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  ClaimFeesError,
  buildClaimTransactions,
  formatTokenAmount,
  scanWithheldFees,
  type FeeScan,
} from "./chain";
import { messages } from "./messages";
import { useT, type Translate } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "../../src/shadcn/input-group";
import { Label } from "../../src/shadcn/label";
import { Skeleton } from "../../src/shadcn/skeleton";
import { Spinner } from "../../src/shadcn/spinner";
import { explorerUrl, shortId, txLinks, type ExplorerLink } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type ToolError = { code: ClaimFeesError["code"] } | { text: string };
type Progress = { current: number; total: number };
type MessageKey = keyof typeof messages.en;

/** 与 chain.ts 中每笔领取交易包含的账户数一致 */
const ACCOUNTS_PER_TX = 20;

const INPUT_ID = "cf-mint";

/** 与地址本身有关的错误显示在输入框下方，其余（如 RPC 不支持）用提示条 */
const MINT_ERRORS: ClaimFeesError["code"][] = ["invalidMint", "mintNotFound", "notToken2022"];

const toToolError = (err: unknown): ToolError => {
  if (err instanceof ClaimFeesError) return { code: err.code };
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return { text: message };
    const named = err.name.trim();
    if (named && named !== "Error") return { text: named };
  }
  return { text: String(err).trim() };
};

const renderError = (error: ToolError, t: Translate<MessageKey>) =>
  "code" in error ? t(error.code) : error.text || t("failed");

const Steps = ({ labels, done }: { labels: string[]; done: boolean[] }) => {
  const current = done.findIndex((d) => !d);
  return (
    <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-xs">
      {labels.map((label, i) => {
        const isDone = done[i];
        const isCurrent = i === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={isCurrent ? "step" : undefined}>
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full border text-[11px] font-semibold transition-colors",
                isDone
                  ? "border-primary bg-primary text-primary-foreground"
                  : isCurrent
                    ? "border-primary text-primary"
                    : "border-border text-muted-foreground",
              )}
            >
              {isDone ? <Check aria-hidden="true" className="size-3" /> : i + 1}
            </span>
            <span className={cn(isDone || isCurrent ? "font-medium text-foreground" : "text-muted-foreground")}>
              {label}
            </span>
            {i < labels.length - 1 ? <span aria-hidden="true" className="h-px w-6 bg-border" /> : null}
          </li>
        );
      })}
    </ol>
  );
};

export const ClaimFeesPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [mint, setMint] = useState("");
  const [scan, setScan] = useState<FeeScan | null>(null);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<ToolError | null>(null);
  const [links, setLinks] = useState<ExplorerLink[] | null>(null);
  const claiming = progress !== null;
  const mintError = error !== null && "code" in error && MINT_ERRORS.includes(error.code);
  const hasFees = scan !== null && scan.accounts.length > 0;

  const runScan = async (address: string) => {
    setChecking(true);
    try {
      setScan(await scanWithheldFees(connection, address));
    } catch (err) {
      setScan(null);
      setError(toToolError(err));
    } finally {
      setChecking(false);
    }
  };

  const check = async (e: FormEvent) => {
    e.preventDefault();
    const address = mint.trim();
    if (!address || checking || claiming) return;
    setError(null);
    setLinks(null);
    await runScan(address);
  };

  const claim = async () => {
    if (!wallet.publicKey || !scan) return;
    setError(null);
    setLinks(null);
    try {
      const txs = await buildClaimTransactions(connection, wallet.publicKey, scan);
      const sigs: string[] = [];
      for (const [index, tx] of txs.entries()) {
        setProgress({ current: index + 1, total: txs.length });
        const sig = await wallet.sendTransaction(tx, connection);
        await connection.confirmTransaction(sig, "confirmed");
        sigs.push(sig);
      }
      setLinks(txLinks(connection.rpcEndpoint, sigs));
      setProgress(null);
      await runScan(mint.trim());
    } catch (err) {
      setError(toToolError(err));
    } finally {
      setProgress(null);
    }
  };

  const reset = () => {
    setMint("");
    setScan(null);
    setError(null);
    setLinks(null);
    document.getElementById(INPUT_ID)?.focus();
  };

  const claimLabel = !claiming
    ? t("claim")
    : progress.total > 1
      ? t("sending", { ...progress })
      : t("claiming");

  return (
    <form
      noValidate
      onSubmit={(e) => void check(e)}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="claim-fees"
    >
      <p className="text-center text-sm text-muted-foreground">{t("intro")}</p>

      <Steps
        labels={[t("stepMint"), t("stepScan"), t("stepClaim")]}
        done={[mint.trim() !== "" && !mintError, scan !== null, links !== null]}
      />

      <div className="grid gap-1.5">
        <Label htmlFor={INPUT_ID}>{t("mintLabel")}</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <InputGroup className="flex-1">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              id={INPUT_ID}
              value={mint}
              placeholder={t("mintPlaceholder")}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={mintError || undefined}
              aria-describedby="cf-mint-msg"
              className="font-mono text-[13px]"
              disabled={claiming}
              onChange={(e) => {
                setMint(e.target.value);
                setScan(null);
                setError(null);
                setLinks(null);
              }}
            />
            {mint && !claiming ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label={t("clear")} onClick={reset}>
                  <X aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
          <Button type="submit" className="sm:w-24" disabled={!mint.trim() || checking || claiming}>
            {checking ? <Spinner /> : null}
            {checking ? t("scanning") : t("scan")}
          </Button>
        </div>
        <p
          id="cf-mint-msg"
          className={cn("text-xs", mintError ? "text-destructive" : "text-muted-foreground")}
        >
          {mintError ? renderError(error, t) : t("mintHint")}
        </p>
      </div>

      {checking && !scan ? (
        <Skeleton className="h-44 w-full rounded-xl" aria-busy="true" />
      ) : null}

      {scan && hasFees ? (
        <section className="overflow-hidden rounded-xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card">
          <div className="grid gap-1 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {t("claimableLabel")}
                <Badge variant="outline" className="px-1.5 py-0 font-mono text-[10px] font-medium">
                  Token-2022
                </Badge>
              </span>
              <a
                href={explorerUrl(connection.rpcEndpoint, "token", scan.mint.toBase58())}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
              >
                {shortId(scan.mint.toBase58())}
                <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            </div>
            <div className="break-all text-3xl font-semibold tabular-nums tracking-tight">
              {formatTokenAmount(scan.amount, scan.decimals)}
            </div>
          </div>
          <dl className="grid grid-cols-2 divide-x border-t text-sm">
            <div className="grid gap-0.5 px-4 py-3 sm:px-5">
              <dt className="text-xs text-muted-foreground">{t("sourceAccounts")}</dt>
              <dd className="font-medium tabular-nums">{scan.accounts.length}</dd>
            </div>
            <div className="grid gap-0.5 px-4 py-3 sm:px-5">
              <dt className="text-xs text-muted-foreground">{t("txCount")}</dt>
              <dd className="font-medium tabular-nums">
                {t("txCountValue", { count: Math.ceil(scan.accounts.length / ACCOUNTS_PER_TX) })}
              </dd>
            </div>
          </dl>
          <div className="grid gap-2 border-t bg-muted/30 p-4 sm:p-5">
            <WalletActionButton
              className="w-full"
              hint={t("claimNeedsWallet")}
              disabled={claiming}
              onClick={() => void claim()}
            >
              {claiming ? <Spinner /> : null}
              {claimLabel}
            </WalletActionButton>
            <p className="text-xs text-muted-foreground">{t("claimNote")}</p>
          </div>
        </section>
      ) : scan ? (
        <section className="grid place-items-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
            <CircleCheck aria-hidden="true" className="size-5" />
          </span>
          <p className="text-sm font-medium">{t("nothing")}</p>
          <p className="text-xs text-muted-foreground">{t("nothingDesc")}</p>
        </section>
      ) : null}

      {error && !mintError ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {renderError(error, t)}
        </Feedback>
      ) : null}
      {links ? (
        <Feedback tone="success" links={links} onDismiss={() => setLinks(null)}>
          {t("claimedOk")}
        </Feedback>
      ) : null}
    </form>
  );
};
