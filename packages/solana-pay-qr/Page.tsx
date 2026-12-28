"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  Radar,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  MAX_DECIMALS,
  buildTransferUrl,
  createReference,
  findPaymentSignature,
  isValidAddress,
  normalizeAmount,
  toQrDataUrl,
  toQrSvg,
  usdcMintFor,
  type TokenChoice,
} from "./pay";
import { messages } from "./messages";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/shadcn/collapsible";
import { Input } from "../../src/shadcn/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../../src/shadcn/input-group";
import { Label } from "../../src/shadcn/label";
import { Separator } from "../../src/shadcn/separator";
import { Skeleton } from "../../src/shadcn/skeleton";
import { Spinner } from "../../src/shadcn/spinner";
import { Switch } from "../../src/shadcn/switch";
import { ToggleGroup, ToggleGroupItem } from "../../src/shadcn/toggle-group";
import { clusterOf, shortId, txLinks, type ExplorerLink } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { SectionHeading } from "../../src/ui/section-heading";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

const POLL_INTERVAL = 3000;

const NETWORK_NAME = { devnet: "Devnet", testnet: "Testnet", "mainnet-beta": "Mainnet" } as const;

const fieldError = "border-destructive focus-visible:ring-destructive";

const segmentItem =
  "h-8 hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm";

const Field = ({
  id,
  label,
  aside,
  message,
  invalid,
  children,
}: {
  id: string;
  label: ReactNode;
  aside?: ReactNode;
  message?: ReactNode;
  invalid?: boolean;
  children: ReactNode;
}) => (
  <div className="grid gap-1.5">
    <div className="flex min-h-6 items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      {aside}
    </div>
    {children}
    {message ? (
      <p id={`${id}-msg`} className={cn("text-xs", invalid ? "text-destructive" : "text-muted-foreground")}>
        {message}
      </p>
    ) : null}
  </div>
);

/** 有 href 时渲染为链接按钮，否则为禁用的普通按钮 */
const LinkButton = ({
  href,
  download,
  children,
}: {
  href?: string;
  download?: string;
  children: ReactNode;
}) =>
  href ? (
    <Button size="sm" variant="outline" asChild>
      <a href={href} download={download}>
        {children}
      </a>
    </Button>
  ) : (
    <Button type="button" size="sm" variant="outline" disabled>
      {children}
    </Button>
  );

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const SolanaPayQrPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const cluster = clusterOf(connection.rpcEndpoint);

  const [recipient, setRecipient] = useState("");
  const [recipientTouched, setRecipientTouched] = useState(false);
  const [token, setToken] = useState<TokenChoice>("sol");
  const [customMint, setCustomMint] = useState("");
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [message, setMessage] = useState("");
  const [memo, setMemo] = useState("");
  const [useReference, setUseReference] = useState(true);
  const [reference, setReference] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [watching, setWatching] = useState(false);
  const [paid, setPaid] = useState<ExplorerLink[] | null>(null);
  const [watchError, setWatchError] = useState(false);

  // 随机值只在客户端生成，避免 SSR 与水合结果不一致
  useEffect(() => setReference(createReference()), []);

  const recipientValid = isValidAddress(recipient);
  const recipientError =
    recipient.trim() !== "" && !recipientValid && (recipientTouched || recipient.trim().length >= 32);
  const mintValid = token !== "custom" || isValidAddress(customMint);
  const mintError = token === "custom" && customMint.trim() !== "" && !mintValid;
  const maxDecimals = MAX_DECIMALS[token];
  const normalizedAmount = normalizeAmount(amount, maxDecimals);
  const amountError = normalizedAmount === null;

  const splToken =
    token === "usdc" ? usdcMintFor(cluster) : token === "custom" ? customMint.trim() : undefined;
  const symbol =
    token === "sol" ? "SOL" : token === "usdc" ? "USDC" : mintValid ? shortId(customMint.trim()) : "SPL";
  const activeReference = useReference ? reference : "";

  const url =
    recipientValid && mintValid && normalizedAmount !== null
      ? buildTransferUrl({
          recipient,
          amount: normalizedAmount,
          splToken,
          reference: activeReference,
          label,
          message,
          memo,
        })
      : null;

  useEffect(() => {
    setWatching(false);
    setPaid(null);
    setWatchError(false);
    if (!url) {
      setQr(null);
      return;
    }
    let cancelled = false;
    toQrDataUrl(url)
      .then((data) => !cancelled && setQr(data))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    if (!watching || !activeReference) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const sig = await findPaymentSignature(connection, activeReference);
        if (cancelled || !sig) return;
        setPaid(txLinks(connection.rpcEndpoint, [sig]));
        setWatching(false);
      } catch {
        if (cancelled) return;
        setWatchError(true);
        setWatching(false);
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), POLL_INTERVAL);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [watching, activeReference, connection]);

  const copyLink = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const fileBase = `solana-pay-${recipientValid ? shortId(recipient.trim(), 4, 4).replace("…", "-") : "qr"}`;

  const downloadSvg = async () => {
    if (!url) return;
    const svg = await toQrSvg(url);
    downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${fileBase}.svg`);
  };

  const startWatch = () => {
    setPaid(null);
    setWatchError(false);
    setWatching(true);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4" data-tool-id="solana-pay-qr">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_19rem] md:items-start">
        <div className="grid min-w-0 gap-5">
          <section className="grid gap-3">
            <SectionHeading index={1} title={t("sectionRecipient")} desc={t("sectionRecipientDesc")} />
            <Field
              id="sp-recipient"
              label={t("recipient")}
              invalid={recipientError}
              message={recipientError ? t("recipientInvalid") : undefined}
              aside={
                <WalletActionButton
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-primary hover:text-primary"
                  hint={t("useMyWalletHint")}
                  onClick={() => {
                    if (!wallet.publicKey) return;
                    setRecipient(wallet.publicKey.toBase58());
                    setRecipientTouched(true);
                  }}
                >
                  {t("useMyWallet")}
                </WalletActionButton>
              }
            >
              <Input
                id="sp-recipient"
                value={recipient}
                placeholder={t("recipientPlaceholder")}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={recipientError || undefined}
                aria-describedby={recipientError ? "sp-recipient-msg" : undefined}
                className={cn("font-mono text-[13px]", recipientError && fieldError)}
                onChange={(e) => setRecipient(e.target.value)}
                onBlur={() => setRecipientTouched(true)}
              />
            </Field>
          </section>

          <Separator />

          <section className="grid gap-4">
            <SectionHeading index={2} title={t("sectionAmount")} desc={t("sectionAmountDesc")} />
            <div className="grid gap-1.5">
              <Label>{t("token")}</Label>
              <ToggleGroup
                type="single"
                value={token}
                onValueChange={(value) => value && setToken(value as TokenChoice)}
                className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
                aria-label={t("token")}
              >
                <ToggleGroupItem value="sol" className={segmentItem}>
                  {t("tokenSol")}
                </ToggleGroupItem>
                <ToggleGroupItem value="usdc" className={segmentItem}>
                  {t("tokenUsdc")}
                </ToggleGroupItem>
                <ToggleGroupItem value="custom" className={segmentItem}>
                  {t("tokenCustom")}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            {token === "custom" ? (
              <Field
                id="sp-mint"
                label={t("customMint")}
                invalid={mintError}
                message={mintError ? t("customMintInvalid") : undefined}
              >
                <Input
                  id="sp-mint"
                  value={customMint}
                  placeholder={t("customMintPlaceholder")}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={mintError || undefined}
                  className={cn("font-mono text-[13px]", mintError && fieldError)}
                  onChange={(e) => setCustomMint(e.target.value)}
                />
              </Field>
            ) : null}
            <Field
              id="sp-amount"
              label={t("amount")}
              aside={<span className="text-xs text-muted-foreground">{t("amountOptional")}</span>}
              invalid={amountError}
              message={amountError ? t("amountInvalid", { decimals: maxDecimals }) : undefined}
            >
              <InputGroup className={cn(amountError && "border-destructive")}>
                <InputGroupInput
                  id="sp-amount"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  aria-invalid={amountError || undefined}
                  className="tabular-nums"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <InputGroupAddon align="inline-end" className="font-mono text-xs">
                  {symbol}
                </InputGroupAddon>
              </InputGroup>
            </Field>
          </section>

          <Separator />

          <section className="grid gap-4">
            <SectionHeading index={3} title={t("sectionDetails")} desc={t("sectionDetailsDesc")} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="sp-label" label={t("label")}>
                <Input
                  id="sp-label"
                  maxLength={64}
                  value={label}
                  placeholder={t("labelPlaceholder")}
                  onChange={(e) => setLabel(e.target.value)}
                />
              </Field>
              <Field id="sp-message" label={t("message")}>
                <Input
                  id="sp-message"
                  maxLength={120}
                  value={message}
                  placeholder={t("messagePlaceholder")}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </Field>
            </div>
            <Collapsible>
              <CollapsibleTrigger className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 transition-transform group-data-[state=open]:rotate-180"
                />
                {t("advanced")}
              </CollapsibleTrigger>
              <CollapsibleContent className="grid gap-4 pt-3">
                <Field id="sp-memo" label={t("memo")} message={t("memoHint")}>
                  <Input
                    id="sp-memo"
                    maxLength={120}
                    value={memo}
                    placeholder={t("memoPlaceholder")}
                    onChange={(e) => setMemo(e.target.value)}
                  />
                </Field>
                <div className="grid gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="sp-reference" className="cursor-pointer">
                      {t("referenceOff")}
                    </Label>
                    <Switch id="sp-reference" checked={useReference} onCheckedChange={setUseReference} />
                  </div>
                  <p className="text-xs text-muted-foreground">{t("referenceHint")}</p>
                  {useReference && reference ? (
                    <div className="flex items-center gap-2">
                      <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1 font-mono text-xs">
                        {reference}
                      </code>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 shrink-0 px-2 text-xs"
                        onClick={() => setReference(createReference())}
                      >
                        <RefreshCw aria-hidden="true" />
                        {t("regenerate")}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </section>
        </div>

        <aside className="grid gap-4 rounded-xl border bg-gradient-to-b from-primary/[0.06] to-card p-4 sm:p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("preview")}
          </span>

          <div className="mx-auto w-full max-w-[15rem]">
            {url && qr ? (
              <img
                src={qr}
                alt={t("preview")}
                className="aspect-square w-full rounded-lg border bg-white p-1.5 shadow-sm"
              />
            ) : url ? (
              <Skeleton className="aspect-square w-full rounded-lg" />
            ) : (
              <div className="grid aspect-square w-full place-items-center rounded-lg border border-dashed bg-card p-6 text-center">
                <div className="grid justify-items-center gap-2">
                  <QrCode aria-hidden="true" className="size-8 text-muted-foreground/60" />
                  <p className="text-xs text-muted-foreground">{t("previewEmpty")}</p>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-0.5 text-center">
            {normalizedAmount ? (
              <span className="text-2xl font-semibold tabular-nums tracking-tight">
                {normalizedAmount} {symbol}
              </span>
            ) : (
              <span className="text-sm font-medium">{t("anyAmount")}</span>
            )}
            <span className="text-xs text-muted-foreground">
              {t("payTo")}{" "}
              <span className="font-mono">
                {recipientValid ? shortId(recipient.trim(), 6, 6) : "—"}
              </span>
              {label.trim() ? ` · ${label.trim()}` : ""}
            </span>
          </div>

          {cluster !== "mainnet-beta" ? (
            <p className="flex items-start gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-2 text-xs text-amber-700 dark:text-amber-400">
              <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
              {t("devnetNote", { network: NETWORK_NAME[cluster] })}
            </p>
          ) : null}

          <div className="grid gap-2">
            <Label className="text-xs text-muted-foreground">{t("link")}</Label>
            <div className="break-all rounded-md border bg-card px-2.5 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {url ?? "solana:…"}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="sm" disabled={!url} onClick={() => void copyLink()}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? t("copied") : t("copy")}
              </Button>
              <LinkButton href={url ?? undefined}>
                <ExternalLink aria-hidden="true" />
                {t("openWallet")}
              </LinkButton>
              <LinkButton href={url && qr ? qr : undefined} download={`${fileBase}.png`}>
                <Download aria-hidden="true" />
                {t("downloadPng")}
              </LinkButton>
              <Button type="button" size="sm" variant="outline" disabled={!url} onClick={() => void downloadSvg()}>
                <Download aria-hidden="true" />
                {t("downloadSvg")}
              </Button>
            </div>
          </div>

          {useReference ? (
            <div className="grid gap-2 border-t pt-4">
              {watching ? (
                <div className="flex items-center justify-between gap-3 rounded-md bg-primary/5 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2 text-primary" aria-live="polite">
                    <Spinner className="size-3.5" />
                    {t("watching")}
                  </span>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setWatching(false)}>
                    {t("stopWatch")}
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="secondary" size="sm" disabled={!url || !reference} onClick={startWatch}>
                  <Radar aria-hidden="true" />
                  {t("watch")}
                </Button>
              )}
            </div>
          ) : null}
        </aside>
      </div>

      {paid ? (
        <Feedback tone="success" links={paid} onDismiss={() => setPaid(null)}>
          {t("paid")} {t("paidNote")}
        </Feedback>
      ) : null}
      {watchError ? (
        <Feedback tone="error" onDismiss={() => setWatchError(false)}>
          {t("watchFailed")}
        </Feedback>
      ) : null}
    </div>
  );
};
