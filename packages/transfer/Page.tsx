"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { getAssociatedTokenAddressSync, getAccount } from "@solana/spl-token";
import type { ToolPageProps } from "../../src/pages/types";
import { buildSolTransfer, buildTokenTransfer, loadMint, type MintChoice, type TransferAsset } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { formatAmount, formatSol, parseAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressField } from "../../src/ui/address-field";
import { ConnectPrompt } from "../../src/ui/connect-prompt";
import { txLinks } from "../../src/ui/explorer";
import { Field } from "../../src/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../../src/shadcn/input-group";
import { Label } from "../../src/shadcn/label";
import { Segmented } from "../../src/ui/segmented";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";
import { cn } from "../../src/shadcn/cn";

const FEE_RESERVE = 10_000_000n;

export const TransferPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [asset, setAsset] = useState<TransferAsset>("sol");
  const [mintText, setMintText] = useState("");
  const [mint, setMint] = useState<MintChoice | null>(null);
  const [mintError, setMintError] = useState<string | null>(null);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [sol, setSol] = useState<bigint | null>(null);
  const [tokenBal, setTokenBal] = useState<bigint | null>(null);
  const owner = wallet.publicKey;

  const refreshSol = useCallback(async () => {
    if (!owner) {
      setSol(null);
      return;
    }
    setSol(BigInt(await connection.getBalance(owner)));
  }, [connection, owner]);

  useEffect(() => {
    void refreshSol();
  }, [refreshSol]);

  useEffect(() => {
    if (asset !== "token") {
      setMint(null);
      setMintError(null);
      setTokenBal(null);
      return;
    }
    const key = parseAddress(mintText);
    if (!mintText.trim()) {
      setMint(null);
      setMintError(null);
      return;
    }
    if (!key) {
      setMint(null);
      setMintError(t("mintInvalid"));
      return;
    }
    let cancelled = false;
    void loadMint(connection, key)
      .then(async (loaded) => {
        if (cancelled) return;
        setMint(loaded);
        setMintError(null);
        if (!owner) return;
        const ata = getAssociatedTokenAddressSync(loaded.mint, owner, false, loaded.programId);
        try {
          const account = await getAccount(connection, ata, "confirmed", loaded.programId);
          if (!cancelled) setTokenBal(account.amount);
        } catch {
          if (!cancelled) setTokenBal(0n);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMint(null);
          setMintError(errorText(err) || t("mintFailed"));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [asset, connection, mintText, owner, t]);

  const decimals = asset === "sol" ? 9 : (mint?.decimals ?? 0);
  const parsed = parseAmount(amount, decimals);
  const available =
    asset === "sol" ? (sol !== null && sol > FEE_RESERVE ? sol - FEE_RESERVE : 0n) : (tokenBal ?? 0n);
  const tooLarge = parsed !== null && parsed > available;
  const amountError = amount.trim() !== "" && (parsed === null || tooLarge);
  const recipientKey = parseAddress(recipient);
  const canSubmit =
    Boolean(owner && recipientKey && parsed !== null && !tooLarge) && (asset === "sol" || mint !== null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!owner || !recipientKey || parsed === null || !canSubmit) return;
    void runner.run(async (send) => {
      const tx =
        asset === "sol" || !mint
          ? buildSolTransfer(owner, recipientKey, parsed)
          : buildTokenTransfer(owner, recipientKey, mint, parsed);
      const sigs = await send([tx]);
      const shown = asset === "sol" ? `${formatSol(parsed, true)} SOL` : formatAmount(parsed, decimals, true);
      setAmount("");
      await refreshSol();
      return { text: t("sentOk", { amount: shown }), links: txLinks(connection.rpcEndpoint, sigs) };
    });
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="transfer">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      {!wallet.connected ? <ConnectPrompt description={t("connectToView")} /> : null}
      {wallet.connected && sol !== null ? (
        <p className="text-sm tabular-nums text-muted-foreground">
          {t("balance")}: {formatSol(sol, true)} SOL
        </p>
      ) : null}

      <div className="grid gap-1.5">
        <Label>{t("asset")}</Label>
        <Segmented
          value={asset}
          onChange={(value) => {
            setAsset(value);
            setAmount("");
          }}
          ariaLabel={t("asset")}
          disabled={runner.working}
          options={[
            { value: "sol", label: t("assetSol") },
            { value: "token", label: t("assetToken") },
          ]}
        />
      </div>

      {asset === "token" ? (
        <AddressField
          id="tf-mint"
          label={t("mint")}
          placeholder={t("mintPlaceholder")}
          value={mintText}
          onChange={setMintText}
          hint={mintError}
          disabled={runner.working}
        />
      ) : null}

      <AddressField
        id="tf-to"
        label={t("recipient")}
        placeholder={t("recipientPlaceholder")}
        value={recipient}
        onChange={setRecipient}
        disabled={runner.working}
      />

      <Field
        id="tf-amount"
        label={t("amount")}
        invalid={amountError}
        message={tooLarge ? t("amountTooLarge") : amountError ? t("amountInvalid", { decimals }) : undefined}
      >
        <InputGroup className={cn(amountError && "border-destructive")}>
          <InputGroupInput
            id="tf-amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            disabled={runner.working}
            className="tabular-nums"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              disabled={available === 0n || runner.working}
              onClick={() => setAmount(asset === "sol" ? formatSol(available) : formatAmount(available, decimals))}
            >
              {t("max")}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Field>

      <WalletActionButton type="submit" hint={t("needsWallet")} disabled={runner.working || (wallet.connected && !canSubmit)}>
        {runner.working ? <Spinner /> : null}
        {runner.working ? t("sending") : t("send")}
      </WalletActionButton>
      <TxFeedback runner={runner} />
    </form>
  );
};
