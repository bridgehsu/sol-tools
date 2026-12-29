"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import type { ToolPageProps } from "../../src/pages/types";
import { buildCreateToken2022Tx, estimateCreateCostLamports, parseFeePercent } from "./chain";
import { messages } from "./messages";
import { formatAmount, parseAmount } from "../../src/chain/amount";
import { useT } from "../../src/i18n";
import { cn } from "../../src/shadcn/cn";
import { Input } from "../../src/shadcn/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../../src/shadcn/input-group";
import { Label } from "../../src/shadcn/label";
import { Separator } from "../../src/shadcn/separator";
import { Spinner } from "../../src/shadcn/spinner";
import { Switch } from "../../src/shadcn/switch";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { explorerUrl, shortId } from "../../src/ui/explorer";
import { Field, fieldError } from "../../src/ui/field";
import { SectionHeading } from "../../src/ui/section-heading";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

/** 与 Metaplex 的展示上限保持一致，避免钱包里被截断 */
const MAX_NAME_BYTES = 32;
const MAX_SYMBOL_BYTES = 10;
const MAX_URI_BYTES = 200;

const URI_PATTERN = /^(https?:\/\/|ipfs:\/\/|ar:\/\/)\S+$/i;

const byteLength = (text: string) => new TextEncoder().encode(text.trim()).length;

const parseDecimals = (value: string) =>
  /^\d$/.test(value.trim()) ? Number(value.trim()) : null;

export const CreateToken2022Page = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [uri, setUri] = useState("");
  const [decimals, setDecimals] = useState("9");
  const [supply, setSupply] = useState("1000000");
  const [feeOn, setFeeOn] = useState(false);
  const [feePercent, setFeePercent] = useState("1");
  const [maxFee, setMaxFee] = useState("");
  const [keepFreeze, setKeepFreeze] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [costLamports, setCostLamports] = useState<number | null>(null);

  const dec = parseDecimals(decimals);
  const units = dec !== null ? parseAmount(supply, dec) : null;
  const feeBps = feeOn ? parseFeePercent(feePercent) : 0;
  const feeValid = feeBps !== null && (!feeOn || feeBps > 0);
  const maxFeeUnits = feeOn && maxFee.trim() !== "" && dec !== null ? parseAmount(maxFee, dec) : null;
  const maxFeeValid = !feeOn || maxFee.trim() === "" || maxFeeUnits !== null;

  const lengthError = (value: string, max: number, required: boolean) => {
    const bytes = byteLength(value);
    if (bytes > max) return t("tooLong", { bytes, max });
    return required && submitted && bytes === 0 ? t("required") : null;
  };
  const nameError = lengthError(name, MAX_NAME_BYTES, true);
  const symbolError = lengthError(symbol, MAX_SYMBOL_BYTES, true);
  const uriError =
    lengthError(uri, MAX_URI_BYTES, false) ??
    (uri.trim() !== "" && !URI_PATTERN.test(uri.trim()) ? t("uriInvalid") : null);
  const decimalsError = dec === null;
  const supplyError = !decimalsError && units === null && (submitted || supply.trim() !== "");

  const input =
    dec !== null && units !== null && feeBps !== null && feeValid && maxFeeValid
      ? {
          name: name.trim(),
          symbol: symbol.trim(),
          uri: uri.trim(),
          decimals: dec,
          supply: units,
          feeBps,
          maxFee: maxFeeUnits,
          keepFreezeAuthority: keepFreeze,
        }
      : null;
  const valid =
    input !== null && input.name !== "" && input.symbol !== "" && !nameError && !symbolError && !uriError;

  // 花费只取决于元数据长度和是否启用转账费
  const costKey = `${byteLength(name)}:${byteLength(symbol)}:${byteLength(uri)}:${feeOn}`;
  useEffect(() => {
    let cancelled = false;
    setCostLamports(null);
    const timer = window.setTimeout(() => {
      estimateCreateCostLamports(connection, {
        name: name.trim(),
        symbol: symbol.trim(),
        uri: uri.trim(),
        feeBps: feeOn ? 1 : 0,
      })
        .then((lamports) => !cancelled && setCostLamports(lamports))
        .catch(() => undefined);
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [connection, costKey]);

  const create = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!wallet.publicKey || !valid || !input) return;
    const payer = wallet.publicKey;
    void runner.run(async (send) => {
      const { tx, mint } = await buildCreateToken2022Tx(connection, payer, input);
      const [sig] = await send([tx], { signers: [mint] });
      const mintId = mint.publicKey.toBase58();
      return {
        text: t("createdOk", { name: input.name, symbol: input.symbol }),
        links: [
          { label: t("mintLink", { id: shortId(mintId, 6, 6) }), href: explorerUrl(connection.rpcEndpoint, "token", mintId) },
          { label: t("txLink", { id: shortId(sig, 6, 6) }), href: explorerUrl(connection.rpcEndpoint, "tx", sig) },
        ],
      };
    });
  };

  const displaySymbol = symbol.trim() || "TKN";
  const displayName = name.trim() || "My Token";
  const percentText = feeBps !== null ? String(feeBps / 100) : "—";

  return (
    <form
      noValidate
      onSubmit={create}
      className="flex min-w-0 flex-col gap-4"
      data-tool-id="create-token-2022"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem] md:items-start">
        <fieldset disabled={runner.working} className="grid min-w-0 gap-5">
          <section className="grid gap-3">
            <SectionHeading index={1} title={t("sectionBasic")} desc={t("sectionBasicDesc")} />
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <Field id="c22-name" label={t("name")} invalid={nameError !== null} message={nameError}>
                <Input
                  id="c22-name"
                  autoComplete="off"
                  placeholder="My Token"
                  aria-invalid={nameError !== null || undefined}
                  className={cn(nameError && fieldError)}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field id="c22-symbol" label={t("symbol")} invalid={symbolError !== null} message={symbolError}>
                <Input
                  id="c22-symbol"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="TKN"
                  aria-invalid={symbolError !== null || undefined}
                  className={cn("font-mono uppercase", symbolError && fieldError)}
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                />
              </Field>
            </div>
            <Field
              id="c22-uri"
              label={t("uri")}
              aside={<span className="text-xs text-muted-foreground">{t("optional")}</span>}
              invalid={uriError !== null}
              message={uriError ?? t("uriHint")}
            >
              <Input
                id="c22-uri"
                autoComplete="off"
                spellCheck={false}
                placeholder="https://…/metadata.json"
                aria-invalid={uriError !== null || undefined}
                aria-describedby="c22-uri-msg"
                className={cn("font-mono text-[13px]", uriError && fieldError)}
                value={uri}
                onChange={(e) => setUri(e.target.value)}
              />
            </Field>
          </section>

          <Separator />

          <section className="grid gap-3">
            <SectionHeading index={2} title={t("sectionParams")} desc={t("sectionParamsDesc")} />
            <div className="grid gap-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
              <Field
                id="c22-decimals"
                label={t("decimals")}
                invalid={decimalsError}
                message={decimalsError ? t("decimalsInvalid") : undefined}
              >
                <Input
                  id="c22-decimals"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={decimalsError || undefined}
                  className={cn("tabular-nums", decimalsError && fieldError)}
                  value={decimals}
                  onChange={(e) => setDecimals(e.target.value)}
                />
              </Field>
              <Field
                id="c22-supply"
                label={t("supply")}
                invalid={supplyError}
                message={supplyError ? t("supplyInvalid") : undefined}
              >
                <InputGroup className={cn(supplyError && "border-destructive")}>
                  <InputGroupInput
                    id="c22-supply"
                    inputMode="decimal"
                    autoComplete="off"
                    aria-invalid={supplyError || undefined}
                    className="tabular-nums"
                    value={supply}
                    onChange={(e) => setSupply(e.target.value)}
                  />
                  <InputGroupAddon align="inline-end" className="font-mono text-xs">
                    {displaySymbol}
                  </InputGroupAddon>
                </InputGroup>
              </Field>
            </div>
            <div className="grid gap-1 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="c22-freeze" className="cursor-pointer">
                  {t("freeze")}
                </Label>
                <Switch id="c22-freeze" checked={keepFreeze} onCheckedChange={setKeepFreeze} />
              </div>
              <p className="text-xs text-muted-foreground">{t("freezeDesc")}</p>
            </div>
          </section>

          <Separator />

          <section className="grid gap-3">
            <SectionHeading index={3} title={t("sectionFee")} desc={t("sectionFeeDesc")} />
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <Label htmlFor="c22-fee-on" className="cursor-pointer">
                {t("enableFee")}
              </Label>
              <Switch id="c22-fee-on" checked={feeOn} onCheckedChange={setFeeOn} />
            </div>
            {feeOn ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="c22-fee"
                  label={t("feePercent")}
                  invalid={!feeValid}
                  message={!feeValid ? t("feeInvalid") : undefined}
                >
                  <InputGroup className={cn(!feeValid && "border-destructive")}>
                    <InputGroupInput
                      id="c22-fee"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-invalid={!feeValid || undefined}
                      className="tabular-nums"
                      value={feePercent}
                      onChange={(e) => setFeePercent(e.target.value)}
                    />
                    <InputGroupAddon align="inline-end" className="font-mono text-xs">
                      %
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
                <Field
                  id="c22-max-fee"
                  label={t("maxFee")}
                  invalid={!maxFeeValid}
                  message={!maxFeeValid ? t("maxFeeInvalid") : t("maxFeeHint")}
                >
                  <InputGroup className={cn(!maxFeeValid && "border-destructive")}>
                    <InputGroupInput
                      id="c22-max-fee"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-invalid={!maxFeeValid || undefined}
                      className="tabular-nums"
                      value={maxFee}
                      onChange={(e) => setMaxFee(e.target.value)}
                    />
                    <InputGroupAddon align="inline-end" className="font-mono text-xs">
                      {displaySymbol}
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
              </div>
            ) : null}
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
          <DetailList>
            <DetailRow label={t("program")}>Token-2022</DetailRow>
            <DetailRow label={t("supply")}>
              {units !== null && dec !== null ? formatAmount(units, dec, true) : "—"}
            </DetailRow>
            <DetailRow label={t("decimals")}>{dec ?? "—"}</DetailRow>
            <DetailRow label={t("fee")}>
              {!feeOn
                ? t("feeNone")
                : maxFeeUnits !== null && dec !== null
                  ? t("feeCapped", { percent: percentText, max: formatAmount(maxFeeUnits, dec, true) })
                  : t("feeValue", { percent: percentText })}
            </DetailRow>
            <DetailRow label={t("freezeAuthority")}>{t(keepFreeze ? "freezeOn" : "freezeOff")}</DetailRow>
            <DetailRow label={t("estimatedCost")}>
              {costLamports === null
                ? t("estimating")
                : t("costValue", { sol: (costLamports / LAMPORTS_PER_SOL).toFixed(4) })}
            </DetailRow>
          </DetailList>
          <div className="grid gap-2">
            <WalletActionButton
              type="submit"
              className="w-full"
              hint={t("createNeedsWallet")}
              disabled={runner.working}
            >
              {runner.working ? <Spinner /> : null}
              {runner.working ? t("creating") : t("create")}
            </WalletActionButton>
            <p className="text-center text-xs text-muted-foreground">{t("footnote")}</p>
          </div>
        </aside>
      </div>

      <TxFeedback runner={runner} />
    </form>
  );
};
