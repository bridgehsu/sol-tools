"use client";

import { useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import { buildMintToTx, mintableLeft } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { formatAmount, parseAmount } from "../../src/chain/amount";
import { useT } from "../../src/i18n";
import { cn } from "../../src/shadcn/cn";
import { Input } from "../../src/shadcn/input";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressField } from "../../src/ui/address-field";
import { shortId, txLinks } from "../../src/ui/explorer";
import { Field, fieldError } from "../../src/ui/field";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Notice } from "../../src/ui/notice";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

export const MintTokensPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [mintAddress, setMintAddress] = useState("");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const mintState = useMint(mintAddress);
  const { mint } = mintState;

  const to = parseAddress(recipient);
  const units = mint ? parseAmount(amount, mint.decimals) : null;
  const tooLarge = mint !== null && units !== null && units > mintableLeft(mint);
  const amountError = mint !== null && amount.trim() !== "" && (units === null || tooLarge);
  const isAuthority =
    mint?.mintAuthority != null && wallet.publicKey != null && mint.mintAuthority.equals(wallet.publicKey);
  const blocked = mint !== null && (mint.mintAuthority === null || (wallet.publicKey !== null && !isAuthority));

  const amountMessage = !mint
    ? undefined
    : tooLarge
      ? t("amountTooLarge", { max: formatAmount(mintableLeft(mint), mint.decimals, true) })
      : amountError
        ? t("amountInvalid", { decimals: mint.decimals })
        : units !== null
          ? t("newSupply", { supply: formatAmount(mint.supply + units, mint.decimals, true) })
          : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!wallet.publicKey || !mint || !to || units === null || tooLarge) return;
    const authority = wallet.publicKey;
    void runner.run(async (send) => {
      const sigs = await send([buildMintToTx(authority, mint, to, units)]);
      mintState.reload();
      setAmount("");
      return {
        text: t("mintedOk", {
          amount: formatAmount(units, mint.decimals, true),
          recipient: shortId(to.toBase58()),
        }),
        links: txLinks(connection.rpcEndpoint, sigs),
      };
    });
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="mint-tokens"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <fieldset disabled={runner.working} className="grid min-w-0 gap-4">
        <MintField id="mt-mint" value={mintAddress} onChange={setMintAddress} state={mintState} />
        {mint && mint.mintAuthority === null ? (
          <Notice>{t("authorityRevoked")}</Notice>
        ) : mint?.mintAuthority && wallet.publicKey && !isAuthority ? (
          <Notice>{t("authorityOther", { authority: shortId(mint.mintAuthority.toBase58(), 6, 6) })}</Notice>
        ) : null}
        <AddressField
          id="mt-recipient"
          label={t("recipient")}
          value={recipient}
          onChange={setRecipient}
          hint={t("recipientHint")}
          withMyWallet
        />
        <Field id="mt-amount" label={t("amount")} invalid={amountError} message={amountMessage}>
          <Input
            id="mt-amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            aria-invalid={amountError || undefined}
            aria-describedby={amountMessage ? "mt-amount-msg" : undefined}
            className={cn("tabular-nums", amountError && fieldError)}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
      </fieldset>
      <WalletActionButton
        type="submit"
        hint={t("mintNeedsWallet")}
        disabled={runner.working || !mint || blocked || !to || units === null || tooLarge}
      >
        {runner.working ? <Spinner /> : null}
        {runner.working ? t("minting") : t("mint")}
      </WalletActionButton>
      <TxFeedback runner={runner} />
    </form>
  );
};
