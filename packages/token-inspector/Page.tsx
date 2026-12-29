"use client";

import { useState, type FormEvent } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { CircleAlert, CircleCheck, Info, Search, TriangleAlert, X } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { inspectToken, MintError, type Finding, type Holder, type TokenReport } from "./chain";
import { messages } from "./messages";
import { formatAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT, type Translate } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Spinner } from "../../src/shadcn/spinner";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import { Skeleton } from "../../src/shadcn/skeleton";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../../src/shadcn/input-group";
import { AddressLink, DetailList, DetailRow } from "../../src/ui/detail-list";
import { explorerUrl, shortId } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Notice } from "../../src/ui/notice";

type ToolError = { code: MintError["code"] } | { text: string };

const INPUT_ID = "ti-mint";

const toError = (err: unknown): ToolError =>
  err instanceof MintError ? { code: err.code } : { text: errorText(err) };

const renderError = (error: ToolError, t: Translate<keyof typeof messages.en>) =>
  "code" in error ? t(error.code) : error.text || t("failed");

const LEVEL_STYLE: Record<Finding["level"], { icon: typeof CircleCheck; className: string }> = {
  good: { icon: CircleCheck, className: "text-primary" },
  warn: { icon: TriangleAlert, className: "text-amber-600 dark:text-amber-400" },
  danger: { icon: CircleAlert, className: "text-destructive" },
};

const FindingList = ({ findings }: { findings: Finding[] }) => {
  const t = useT(messages);
  return (
    <ul className="grid gap-1.5">
      {findings.map((finding) => {
        const style = LEVEL_STYLE[finding.level];
        const Icon = style.icon;
        return (
          <li key={finding.id} className="flex items-start gap-2 text-sm">
            <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", style.className)} />
            <span className="min-w-0 break-words">
              {t(`f_${finding.id}` as never, finding.detail as never)}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

const HolderRows = ({ holders, endpoint, decimals, supply }: { holders: Holder[]; endpoint: string; decimals: number; supply: bigint }) => {
  const t = useT(messages);
  return (
    <div className="grid gap-1">
      {holders.slice(0, 20).map((holder) => (
        <div key={holder.owner} className="flex items-center gap-3 rounded-md px-1 py-1.5 text-sm hover:bg-foreground/[0.02]">
          <div className="grid min-w-0 flex-1 gap-1">
            <AddressLink endpoint={endpoint} id={holder.owner} className="text-xs" />
            <div className="h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary/60"
                style={{ width: `${Math.min(100, holder.percent)}%` }}
              />
            </div>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <div className="tabular-nums">{formatAmount(holder.amount, decimals, true)}</div>
            <div className="tabular-nums">{holder.percent}%</div>
          </div>
        </div>
      ))}
      {holders.length > 20 ? <p className="px-1 text-xs text-muted-foreground">{t("holdersCount", { count: 20 })}</p> : null}
    </div>
  );
};

export const TokenInspectorPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [mint, setMint] = useState("");
  const [report, setReport] = useState<TokenReport | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<ToolError | null>(null);

  const check = async (e: FormEvent) => {
    e.preventDefault();
    const address = mint.trim();
    if (!address || checking) return;
    setChecking(true);
    setError(null);
    setReport(null);
    try {
      setReport(await inspectToken(connection, address));
    } catch (err) {
      setError(toError(err));
    } finally {
      setChecking(false);
    }
  };

  const symbol = report?.symbol ?? "";

  return (
    <form
      noValidate
      onSubmit={(e) => void check(e)}
      className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-4"
      data-tool-id="token-inspector"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="grid gap-1.5">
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
              className="font-mono text-[13px]"
              disabled={checking}
              onChange={(e) => {
                setMint(e.target.value);
                setReport(null);
                setError(null);
              }}
            />
            {mint && !checking ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="Clear"
                  onClick={() => {
                    setMint("");
                    setReport(null);
                    setError(null);
                    document.getElementById(INPUT_ID)?.focus();
                  }}
                >
                  <X aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
          <Button type="submit" disabled={!mint.trim() || checking}>
            {checking ? <Spinner /> : null}
            {checking ? t("inspecting") : t("inspect")}
          </Button>
        </div>
      </div>

      {checking && !report ? <Skeleton className="h-64 w-full rounded-xl" aria-busy="true" /> : null}
      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {renderError(error, t)}
        </Feedback>
      ) : null}

      {report ? (
        <div className="grid gap-4">
          {/* 头部卡 */}
          <section className="overflow-hidden rounded-xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card">
            <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary/30 to-primary/5 font-mono text-lg font-semibold text-primary ring-1 ring-primary/20">
                {(symbol || report.name || "?").slice(0, 4)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold">{report.name ?? shortId(mint.trim())}</h2>
                  {symbol ? <Badge variant="secondary">{symbol}</Badge> : null}
                  <Badge variant="outline">{report.program}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {report.supply > 0n
                    ? t("supplyValue", { amount: formatAmount(report.supply, report.decimals, true), symbol: symbol || "?" })
                    : t("supply")}
                </div>
              </div>
              <a
                href={explorerUrl(connection.rpcEndpoint, "token", mint.trim())}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
              >
                {t("viewMint")}
              </a>
            </div>
            <dl className="grid grid-cols-2 divide-x border-t text-sm sm:grid-cols-4">
              <DetailRow label={t("mintAuthority")}>
                {report.mintAuthority ? shortId(report.mintAuthority) : t("revoked")}
              </DetailRow>
              <DetailRow label={t("freezeAuthority")}>
                {report.freezeAuthority ? shortId(report.freezeAuthority) : t("revoked")}
              </DetailRow>
              <DetailRow label={t("decimals")}>{report.decimals}</DetailRow>
              <DetailRow label={t("metadata")}>
                <span className="max-w-[9rem] truncate">
                  {report.metaplex?.name ?? report.token2022Name ?? t("noMetadata")}
                </span>
              </DetailRow>
            </dl>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="grid gap-3 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">{t("findingsTitle")}</h3>
              <FindingList findings={report.findings} />
            </section>
            <section className="grid gap-3 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">{t("extTitle")}</h3>
              {report.extensions.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("noExtensions")}</p>
              ) : (
                <ul className="grid gap-1.5">
                  {report.extensions.map((ext, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 break-words">
                        {t(`e_${ext.id}` as never, ext.detail as never)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="grid gap-3 rounded-xl border p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">{t("holdersTitle")}</h3>
              {report.top10Percent !== null ? (
                <Badge variant={report.top10Percent >= 80 ? "destructive" : report.top10Percent >= 50 ? "secondary" : "outline"}>
                  {t("top10Share", { percent: report.top10Percent })}
                </Badge>
              ) : null}
            </div>
            {report.holders === null ? (
              <Notice tone="info">{t("holdersUnavailable")}</Notice>
            ) : report.holders.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("holdersUnavailable")}</p>
            ) : (
              <HolderRows
                holders={report.holders}
                endpoint={connection.rpcEndpoint}
                decimals={report.decimals}
                supply={report.supply}
              />
            )}
          </section>
        </div>
      ) : checking ? (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
          <Spinner className="size-3.5" />
          {t("loading")}
        </p>
      ) : null}
    </form>
  );
};
