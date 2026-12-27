"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import type { ToolPageProps } from "@/pages/types";
import { U64_MAX, buildCreateTokenTx, estimateCreateCostLamports } from "./chain";
import { messages } from "./messages";
import { useT } from "@/i18n";
import { cn } from "@/shadcn/cn";
import { Input } from "@/shadcn/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shadcn/input-group";
import { Label } from "@/shadcn/label";
import { Separator } from "@/shadcn/separator";
import { Spinner } from "@/shadcn/spinner";
import { explorerUrl, shortId, type ExplorerLink } from "@/ui/explorer";
import { Feedback } from "@/ui/feedback";
import { WalletActionButton } from "@/ui/wallet-action-button";

const errorText = (err: unknown): string => {
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return message;
    const named = err.name.trim();
    if (named && named !== "Error") return named;
  }
  return String(err).trim();
};

type Result = { text: string; links: ExplorerLink[] };

const DECIMAL_PRESETS = [6, 9];
const SUPPLY_PRESETS = [
  { label: "1M", value: 1_000_000 },
  { label: "100M", value: 100_000_000 },
  { label: "1B", value: 1_000_000_000 },
];

const parseDecimals = (value: string) => {
  const dec = Number(value.trim());
  return value.trim() !== "" && Number.isInteger(dec) && dec >= 0 && dec <= 9 ? dec : null;
};

const parseSupply = (value: string) => {
  const qty = Number(value.replace(/[,\s_]/g, ""));
  return Number.isFinite(qty) && qty > 0 ? qty : null;
};

const formatNumber = (value: number, maxFraction = 9) =>
  value.toLocaleString("en-US", { maximumFractionDigits: maxFraction });

const maxSupplyFor = (decimals: number) => Number(U64_MAX / 10n ** BigInt(decimals));

const fieldError = "border-destructive focus-visible:ring-destructive";

const SectionHeading = ({ index, title, desc }: { index: number; title: string; desc: string }) => (
  <div className="flex items-start gap-2.5">
    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
      {index}
    </span>
    <div className="grid gap-0.5">
      <h3 className="text-sm font-semibold leading-5">{title}</h3>
      <p className="text-xs text-muted-foreground">{desc}</p>
    </div>
  </div>
);

/** 快捷取值胶囊：选中态与当前输入值一致时高亮 */
const QuickPick = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      "h-6 rounded-full border px-2.5 text-xs font-medium tabular-nums transition-colors",
      active
        ? "border-primary/40 bg-primary/10 text-primary"
        : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
    )}
  >
    {children}
  </button>
);

const SummaryRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="min-w-0 truncate text-right font-medium tabular-nums">{children}</dd>
  </div>
);

export const CreateTokenPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [name, setName] = useState("My Token");
  const [symbol, setSymbol] = useState("TKN");
  const [decimals, setDecimals] = useState("9");
  const [supply, setSupply] = useState("1000000");
  const [submitted, setSubmitted] = useState(false);
  const [costLamports, setCostLamports] = useState<number | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let cancelled = false;
    setCostLamports(null);
    estimateCreateCostLamports(connection)
      .then((lamports) => !cancelled && setCostLamports(lamports))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [connection]);

  const dec = parseDecimals(decimals);
  const qty = parseSupply(supply);
  const tooLarge = dec !== null && qty !== null && qty > maxSupplyFor(dec);
  const decimalsError = submitted && dec === null;
  const supplyError = (submitted && qty === null) || tooLarge;
  const displaySymbol = symbol.trim() || "TKN";
  const displayName = name.trim() || "My Token";

  const supplyMessage = tooLarge
    ? t("supplyTooLarge", { decimals: dec ?? 0, max: formatNumber(maxSupplyFor(dec ?? 0), 0) })
    : supplyError
      ? t("supplyInvalid")
      : qty !== null
        ? t("supplyEquals", { amount: formatNumber(qty, dec ?? 9), symbol: displaySymbol })
        : null;

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!wallet.publicKey || dec === null || qty === null || tooLarge) return;
    setWorking(true);
    setError(null);
    setResult(null);
    try {
      const { tx, mint } = await buildCreateTokenTx(connection, wallet.publicKey, {
        decimals: dec,
        supply: qty,
      });
      const sig = await wallet.sendTransaction(tx, connection, { signers: [mint] });
      await connection.confirmTransaction(sig, "confirmed");
      const mintId = mint.publicKey.toBase58();
      setResult({
        text: t("createdOk", { name: displayName, symbol: displaySymbol }),
        links: [
          { label: t("mintLink", { id: shortId(mintId, 6, 6) }), href: explorerUrl(connection.rpcEndpoint, "token", mintId) },
          { label: t("txLink", { id: shortId(sig, 6, 6) }), href: explorerUrl(connection.rpcEndpoint, "tx", sig) },
        ],
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void create(e)}
      className="flex min-w-0 flex-col gap-4"
      data-tool-id="create-token"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem] md:items-start">
        <fieldset disabled={working} className="grid min-w-0 gap-5">
          <section className="grid gap-3">
            <SectionHeading index={1} title={t("sectionBasic")} desc={t("sectionBasicDesc")} />
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <div className="grid gap-1.5">
                <Label htmlFor="ct-name">{t("name")}</Label>
                <Input
                  id="ct-name"
                  maxLength={32}
                  autoComplete="off"
                  placeholder="My Token"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ct-symbol">{t("symbol")}</Label>
                <Input
                  id="ct-symbol"
                  maxLength={10}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="TKN"
                  className="font-mono uppercase"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                />
              </div>
            </div>
          </section>

          <Separator />

          <section className="grid gap-4">
            <SectionHeading index={2} title={t("sectionParams")} desc={t("sectionParamsDesc")} />
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="ct-decimals">{t("decimals")}</Label>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">{t("common")}</span>
                  {DECIMAL_PRESETS.map((preset) => (
                    <QuickPick key={preset} active={dec === preset} onClick={() => setDecimals(String(preset))}>
                      {preset}
                    </QuickPick>
                  ))}
                </div>
              </div>
              <Input
                id="ct-decimals"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={decimalsError || undefined}
                aria-describedby="ct-decimals-msg"
                className={cn("tabular-nums", decimalsError && fieldError)}
                value={decimals}
                onChange={(e) => setDecimals(e.target.value)}
              />
              <p
                id="ct-decimals-msg"
                className={cn("text-xs", decimalsError ? "text-destructive" : "text-muted-foreground")}
              >
                {decimalsError
                  ? t("decimalsInvalid")
                  : dec !== null
                    ? t("smallestUnit", { unit: dec === 0 ? "1" : (1 / 10 ** dec).toFixed(dec) })
                    : null}
              </p>
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="ct-supply">{t("supply")}</Label>
                <div className="flex items-center gap-1.5">
                  {SUPPLY_PRESETS.map((preset) => (
                    <QuickPick
                      key={preset.label}
                      active={qty === preset.value}
                      onClick={() => setSupply(String(preset.value))}
                    >
                      {preset.label}
                    </QuickPick>
                  ))}
                </div>
              </div>
              <InputGroup className={cn(supplyError && "border-destructive")}>
                <InputGroupInput
                  id="ct-supply"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-invalid={supplyError || undefined}
                  aria-describedby="ct-supply-msg"
                  className="tabular-nums"
                  value={supply}
                  onChange={(e) => setSupply(e.target.value)}
                />
                <InputGroupAddon align="inline-end" className="font-mono text-xs">
                  {displaySymbol}
                </InputGroupAddon>
              </InputGroup>
              <p
                id="ct-supply-msg"
                className={cn("text-xs tabular-nums", supplyError ? "text-destructive" : "text-muted-foreground")}
              >
                {supplyMessage}
              </p>
            </div>
          </section>
        </fieldset>

        <aside className="grid gap-4 rounded-xl border bg-gradient-to-b from-primary/[0.06] to-card p-4 sm:p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("preview")}
          </span>
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary/30 to-primary/5 font-mono text-sm font-semibold text-primary ring-1 ring-primary/20">
              {displaySymbol.slice(0, 4)}
            </span>
            <div className="min-w-0">
              <div className="truncate font-semibold">{displayName}</div>
              <div className="font-mono text-xs text-muted-foreground">{displaySymbol}</div>
            </div>
          </div>
          <dl className="divide-y">
            <SummaryRow label={t("supply")}>{qty !== null && !tooLarge ? formatNumber(qty, dec ?? 9) : "—"}</SummaryRow>
            <SummaryRow label={t("decimals")}>{dec ?? "—"}</SummaryRow>
            <SummaryRow label={t("authority")}>
              {wallet.publicKey ? shortId(wallet.publicKey.toBase58()) : t("currentWallet")}
            </SummaryRow>
            <SummaryRow label={t("estimatedCost")}>
              {costLamports === null
                ? t("estimating")
                : t("costValue", { sol: (costLamports / LAMPORTS_PER_SOL).toFixed(4) })}
            </SummaryRow>
          </dl>
          <div className="grid gap-2">
            <WalletActionButton
              type="submit"
              className="w-full"
              hint={t("createNeedsWallet")}
              disabled={working}
            >
              {working ? <Spinner /> : null}
              {working ? t("creating") : t("create")}
            </WalletActionButton>
            <p className="text-center text-xs text-muted-foreground">{t("footnote")}</p>
          </div>
        </aside>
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
    </form>
  );
};
