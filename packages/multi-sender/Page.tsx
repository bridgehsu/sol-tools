"use client";

import { useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  SOL_BATCH,
  TOKEN_BATCH,
  buildSolBatches,
  buildTokenBatches,
  fetchBalance,
  parseRecipients,
  type ParseIssueCode,
} from "./chain";
import { messages } from "./messages";
import { formatAmount } from "../../src/chain/amount";
import { useT } from "../../src/i18n";
import { cn } from "../../src/shadcn/cn";
import { Input } from "../../src/shadcn/input";
import { Label } from "../../src/shadcn/label";
import { Spinner } from "../../src/shadcn/spinner";
import { Textarea } from "../../src/shadcn/textarea";
import { ConfirmDialog } from "../../src/ui/confirm-dialog";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { shortId, txLinks, type ExplorerLink } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Field } from "../../src/ui/field";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Notice } from "../../src/ui/notice";
import { Segmented } from "../../src/ui/segmented";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type Asset = "sol" | "token";

const ISSUE_LIMIT = 5;
const SOL_DECIMALS = 9;

const ISSUE: Record<ParseIssueCode, "issueFormat" | "issueAddress" | "issueAmount"> = {
  format: "issueFormat",
  address: "issueAddress",
  amount: "issueAmount",
};

export const MultiSenderPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [asset, setAsset] = useState<Asset>("sol");
  const [mintAddress, setMintAddress] = useState("");
  const [text, setText] = useState("");
  const [defaultAmount, setDefaultAmount] = useState("");
  const [balance, setBalance] = useState<bigint | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [partial, setPartial] = useState<{ count: number; links: ExplorerLink[] } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const mintState = useMint(asset === "token" ? mintAddress : "");
  const mint = asset === "token" ? mintState.mint : null;

  const assetReady = asset === "sol" || mint !== null;
  const decimals = mint ? mint.decimals : SOL_DECIMALS;
  const symbol = asset === "sol" ? "SOL" : mint ? shortId(mint.address.toBase58()) : "";
  const parsed = useMemo(() => parseRecipients(text, decimals, defaultAmount), [text, decimals, defaultAmount]);
  const txCount = Math.ceil(parsed.rows.length / (asset === "sol" ? SOL_BATCH : TOKEN_BATCH));
  const totalText = formatAmount(parsed.total, decimals, true);
  const insufficient = balance !== null && parsed.total > balance;

  const owner = wallet.publicKey;
  const mintKey = mint?.address.toBase58();
  useEffect(() => {
    setBalance(null);
    if (!owner || !assetReady) return;
    let cancelled = false;
    fetchBalance(connection, owner, mint)
      .then((value) => !cancelled && setBalance(value))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // mint 对象每次读取都会变，按地址判断是否需要重新查询
  }, [connection, owner, assetReady, mintKey, refresh]);

  const send = () => {
    if (!owner || !assetReady || parsed.rows.length === 0) return;
    const batches = mint ? buildTokenBatches(owner, mint, parsed.rows) : buildSolBatches(owner, parsed.rows);
    const lines = text.split(/\r?\n/);
    setPartial(null);
    void runner.run(async (sendTxs) => {
      const done: string[] = [];
      try {
        await sendTxs(
          batches.map((batch) => batch.tx),
          { onSent: (sig) => done.push(sig) },
        );
      } catch (err) {
        if (done.length > 0) {
          // 已到账的行从名单移除，避免重发
          const paid = new Set(batches.slice(0, done.length).flatMap((batch) => batch.rows.map((row) => row.line)));
          setText(lines.filter((_, index) => !paid.has(index + 1)).join("\n"));
          setPartial({ count: paid.size, links: txLinks(connection.rpcEndpoint, done) });
        }
        throw err;
      } finally {
        setRefresh((n) => n + 1);
      }
      setText("");
      return {
        text: t("sentOk", { total: totalText, symbol, count: parsed.rows.length }),
        links: txLinks(connection.rpcEndpoint, done),
      };
    });
  };

  const canSend = assetReady && parsed.rows.length > 0 && parsed.issues.length === 0 && !insufficient;

  return (
    <div className="flex min-w-0 flex-col gap-4" data-tool-id="multi-sender">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem] md:items-start">
        <fieldset disabled={runner.working} className="grid min-w-0 gap-4">
          <div className="grid gap-1.5">
            <Label>{t("asset")}</Label>
            <Segmented
              value={asset}
              onChange={setAsset}
              ariaLabel={t("asset")}
              disabled={runner.working}
              options={[
                { value: "sol", label: t("assetSol") },
                { value: "token", label: t("assetToken") },
              ]}
            />
          </div>
          {asset === "token" ? (
            <MintField id="ms-mint" value={mintAddress} onChange={setMintAddress} state={mintState} />
          ) : null}
          <Field
            id="ms-list"
            label={t("recipients")}
            message={t("recipientsHint")}
          >
            <Textarea
              id="ms-list"
              rows={8}
              spellCheck={false}
              autoComplete="off"
              placeholder={t("recipientsPlaceholder")}
              aria-describedby="ms-list-msg"
              aria-invalid={parsed.issues.length > 0 || undefined}
              className={cn(
                "font-mono text-[13px] leading-relaxed",
                parsed.issues.length > 0 && "border-destructive focus-visible:ring-destructive",
              )}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          {parsed.issues.length > 0 ? (
            <ul className="grid gap-0.5 text-xs text-destructive" role="alert">
              {parsed.issues.slice(0, ISSUE_LIMIT).map((issue) => (
                <li key={issue.line}>
                  {t("issueLine", { line: issue.line, reason: t(ISSUE[issue.code], { decimals }) })}
                </li>
              ))}
              {parsed.issues.length > ISSUE_LIMIT ? (
                <li>{t("issueMore", { count: parsed.issues.length - ISSUE_LIMIT })}</li>
              ) : null}
            </ul>
          ) : null}
          <Field
            id="ms-default"
            label={t("defaultAmount")}
            aside={<span className="text-xs text-muted-foreground">{t("optional")}</span>}
          >
            <Input
              id="ms-default"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              className="tabular-nums"
              value={defaultAmount}
              onChange={(e) => setDefaultAmount(e.target.value)}
            />
          </Field>
        </fieldset>

        <aside className="grid gap-4 rounded-xl border bg-gradient-to-b from-primary/[0.06] to-card p-4 sm:p-5">
          <DetailList>
            <DetailRow label={t("summaryRecipients")}>{parsed.rows.length}</DetailRow>
            <DetailRow label={t("summaryTotal")}>
              {totalText} {symbol}
            </DetailRow>
            <DetailRow label={t("summaryTxs")}>{txCount}</DetailRow>
            <DetailRow label={t("summaryBalance")}>
              {balance !== null ? `${formatAmount(balance, decimals, true)} ${symbol}` : "—"}
            </DetailRow>
          </DetailList>
          {insufficient ? <Notice>{t("insufficient")}</Notice> : null}
          {parsed.duplicates > 0 ? <Notice>{t("duplicates", { count: parsed.duplicates })}</Notice> : null}
          {asset === "token" ? <Notice tone="info">{t("rentNote")}</Notice> : null}
          <WalletActionButton
            className="w-full"
            hint={t("sendNeedsWallet")}
            disabled={runner.working || !canSend}
            onClick={() => setConfirming(true)}
          >
            {runner.working ? <Spinner /> : null}
            {runner.working
              ? (runner.progressText ?? t("sending"))
              : t("send", { count: parsed.rows.length })}
          </WalletActionButton>
        </aside>
      </div>

      {partial ? (
        <Feedback tone="success" links={partial.links} onDismiss={() => setPartial(null)}>
          {t("partial", { count: partial.count })}
        </Feedback>
      ) : null}
      <TxFeedback runner={runner} />

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("confirmTitle", { total: totalText, symbol, count: parsed.rows.length })}
        description={t("confirmDesc", { txs: txCount })}
        confirmText={t("confirmAction")}
        onConfirm={send}
      />
    </div>
  );
};
