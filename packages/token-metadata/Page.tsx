"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  buildCreateMetadataTx,
  buildUpdateMetadataTx,
  byteLength,
  metadataJsonTemplate,
} from "./chain";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import {
  MAX_NAME_LENGTH,
  MAX_SYMBOL_LENGTH,
  MAX_URI_LENGTH,
  fetchMetadata,
  type MetaplexMetadata,
} from "../../src/chain/metaplex";
import { useT } from "../../src/i18n";
import { cn } from "../../src/shadcn/cn";
import { Input } from "../../src/shadcn/input";
import { Label } from "../../src/shadcn/label";
import { Spinner } from "../../src/shadcn/spinner";
import { Switch } from "../../src/shadcn/switch";
import { ConfirmDialog } from "../../src/ui/confirm-dialog";
import { CopyButton } from "../../src/ui/copy-button";
import { shortId, txLinks } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Field, fieldError } from "../../src/ui/field";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Notice } from "../../src/ui/notice";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

/** undefined：尚未读取；null：链上没有 Metadata */
type Existing = MetaplexMetadata | null | undefined;

const URI_PATTERN = /^(https?:\/\/|ipfs:\/\/|ar:\/\/)\S+$/i;

export const TokenMetadataPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [mintAddress, setMintAddress] = useState("");
  const [existing, setExisting] = useState<Existing>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [uri, setUri] = useState("");
  const [flag, setFlag] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [nonce, setNonce] = useState(0);
  const mintState = useMint(mintAddress);
  const { mint } = mintState;
  const mintKey = mint?.address.toBase58();

  useEffect(() => {
    setExisting(undefined);
    setLoadError(null);
    setSubmitted(false);
    setFlag(false);
    if (!mint) return;
    let cancelled = false;
    fetchMetadata(connection, mint.address)
      .then((metadata) => {
        if (cancelled) return;
        setExisting(metadata);
        setName(metadata?.name ?? "");
        setSymbol(metadata?.symbol ?? "");
        setUri(metadata?.uri ?? "");
      })
      .catch((err: unknown) => !cancelled && setLoadError(errorText(err) || t("loadFailed")));
    return () => {
      cancelled = true;
    };
    // 只在 Mint 变化或交易完成后重新读取
  }, [connection, mintKey, nonce]);

  const owner = wallet.publicKey;
  const creating = existing === null;
  const authority = existing ? existing.updateAuthority : (mint?.mintAuthority ?? null);
  const isAuthority = authority !== null && owner !== null && authority.equals(owner);
  const locked = existing ? !existing.isMutable : false;
  const blocked = locked || authority === null || (owner !== null && !isAuthority);

  const fields = { name, symbol, uri };
  const check = (value: string, max: number, required: boolean) => {
    const bytes = byteLength(value.trim());
    if (bytes > max) return t("tooLong", { bytes, max });
    return required && submitted && bytes === 0 ? t("required") : null;
  };
  const nameError = check(name, MAX_NAME_LENGTH, true);
  const symbolError = check(symbol, MAX_SYMBOL_LENGTH, true);
  const uriError =
    check(uri, MAX_URI_LENGTH, false) ??
    (uri.trim() !== "" && !URI_PATTERN.test(uri.trim()) ? t("uriInvalid") : null);
  const valid =
    name.trim() !== "" && symbol.trim() !== "" && !nameError && !symbolError && !uriError;

  const send = () => {
    if (!owner || !mint || existing === undefined) return;
    void runner.run(async (sendTxs) => {
      const tx = existing
        ? buildUpdateMetadataTx(owner, existing, fields, flag)
        : buildCreateMetadataTx(owner, mint, fields, !flag);
      const sigs = await sendTxs([tx]);
      setNonce((n) => n + 1);
      return {
        text: t(existing ? "updatedOk" : "createdOk", { symbol: symbol.trim() }),
        links: txLinks(connection.rpcEndpoint, sigs),
      };
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!valid || blocked || existing === undefined) return;
    // 更新时勾选「永久锁定」需要二次确认
    if (existing && flag) setConfirming(true);
    else send();
  };

  const ready = mint !== null && existing !== undefined;

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="token-metadata"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <MintField
        id="tm-mint"
        value={mintAddress}
        onChange={setMintAddress}
        state={mintState}
        disabled={runner.working}
      />

      {loadError !== null ? (
        <Feedback tone="error" onDismiss={() => setLoadError(null)}>
          {loadError}
        </Feedback>
      ) : mint && existing === undefined ? (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
          <Spinner className="size-3.5" />
          {t("loadingMeta")}
        </p>
      ) : null}

      {ready ? (
        <>
          <Notice tone="info">{t(creating ? "modeCreate" : "modeUpdate")}</Notice>
          {locked ? (
            <Notice>{t("immutable")}</Notice>
          ) : authority === null ? (
            <Notice>{t("mintAuthorityRevoked")}</Notice>
          ) : owner && !isAuthority ? (
            <Notice>
              {t(creating ? "needMintAuthority" : "needUpdateAuthority", {
                authority: shortId(authority.toBase58(), 6, 6),
              })}
            </Notice>
          ) : null}
          {mint.isToken2022 ? <Notice tone="info">{t("token2022Note")}</Notice> : null}

          <fieldset disabled={runner.working || locked} className="grid min-w-0 gap-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <Field id="tm-name" label={t("name")} invalid={nameError !== null} message={nameError}>
                <Input
                  id="tm-name"
                  autoComplete="off"
                  placeholder="My Token"
                  aria-invalid={nameError !== null || undefined}
                  className={cn(nameError && fieldError)}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field id="tm-symbol" label={t("symbol")} invalid={symbolError !== null} message={symbolError}>
                <Input
                  id="tm-symbol"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="TKN"
                  aria-invalid={symbolError !== null || undefined}
                  className={cn("font-mono", symbolError && fieldError)}
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                />
              </Field>
            </div>
            <Field
              id="tm-uri"
              label={t("uri")}
              invalid={uriError !== null}
              message={uriError ?? t("uriHint")}
              aside={
                <CopyButton
                  variant="ghost"
                  className="h-6 px-2 text-xs text-primary hover:text-primary"
                  value={metadataJsonTemplate(fields)}
                  label={t("copyTemplate")}
                />
              }
            >
              <Input
                id="tm-uri"
                autoComplete="off"
                spellCheck={false}
                placeholder={t("uriPlaceholder")}
                aria-invalid={uriError !== null || undefined}
                aria-describedby="tm-uri-msg"
                className={cn("font-mono text-[13px]", uriError && fieldError)}
                value={uri}
                onChange={(e) => setUri(e.target.value)}
              />
            </Field>
            <div className="grid gap-1 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="tm-flag" className="cursor-pointer">
                  {t(creating ? "mutable" : "lock")}
                </Label>
                <Switch
                  id="tm-flag"
                  checked={creating ? !flag : flag}
                  onCheckedChange={(checked) => setFlag(creating ? !checked : checked)}
                />
              </div>
              <p className="text-xs text-muted-foreground">{t(creating ? "mutableDesc" : "lockDesc")}</p>
            </div>
          </fieldset>
        </>
      ) : null}

      <WalletActionButton
        type="submit"
        hint={t("needsWallet")}
        disabled={runner.working || !ready || blocked}
      >
        {runner.working ? <Spinner /> : null}
        {runner.working ? t("working") : t(existing ? "update" : "create")}
      </WalletActionButton>
      <TxFeedback runner={runner} />

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive
        title={t("confirmLockTitle")}
        description={t("confirmLockDesc")}
        confirmText={t("confirmLock")}
        onConfirm={send}
      />
    </form>
  );
};
