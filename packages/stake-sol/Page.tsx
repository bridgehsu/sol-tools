"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Keypair } from "@solana/web3.js";
import type { ToolPageProps } from "../../src/pages/types";
import { assertVoteAccount, buildStakeTx, stakeRent } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { formatSol, parseAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../../src/shadcn/input-group";
import { Spinner } from "../../src/shadcn/spinner";
import { cn } from "../../src/shadcn/cn";
import { AddressField } from "../../src/ui/address-field";
import { ConnectPrompt } from "../../src/ui/connect-prompt";
import { shortId, txLinks } from "../../src/ui/explorer";
import { Field } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

const FEE_RESERVE = 10_000_000n;

export const StakeSolPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [vote, setVote] = useState("");
  const [amount, setAmount] = useState("");
  const [sol, setSol] = useState<bigint | null>(null);
  const [rent, setRent] = useState<bigint | null>(null);
  const owner = wallet.publicKey;

  const refresh = useCallback(async () => {
    const nextRent = BigInt(await stakeRent(connection));
    setRent(nextRent);
    if (!owner) {
      setSol(null);
      return;
    }
    setSol(BigInt(await connection.getBalance(owner)));
  }, [connection, owner]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const stakeLamports = parseAmount(amount, 9);
  const reserve = (rent ?? 0n) + FEE_RESERVE;
  const maxStake = sol !== null && sol > reserve ? sol - reserve : 0n;
  const tooLarge = stakeLamports !== null && stakeLamports > maxStake;
  const amountError = amount.trim() !== "" && (stakeLamports === null || tooLarge);
  const voteKey = parseAddress(vote);
  const canSubmit = Boolean(owner && voteKey && stakeLamports !== null && !tooLarge && rent !== null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!owner || !voteKey || stakeLamports === null || rent === null || !canSubmit) return;
    void runner.run(async (send) => {
      await assertVoteAccount(connection, voteKey);
      const stakeAccount = Keypair.generate();
      const lamports = Number(stakeLamports + rent);
      const sigs = await send([buildStakeTx(owner, stakeAccount, voteKey, lamports)], { signers: [stakeAccount] });
      const shown = formatSol(stakeLamports, true);
      const account = shortId(stakeAccount.publicKey.toBase58(), 4, 4);
      setAmount("");
      await refresh();
      return {
        text: t("stakedOk", { amount: shown, account }),
        links: txLinks(connection.rpcEndpoint, sigs),
      };
    });
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="stake-sol">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      {!wallet.connected ? <ConnectPrompt description={t("connectToView")} /> : null}
      {sol !== null ? (
        <p className="text-sm tabular-nums text-muted-foreground">
          {t("balance")}: {formatSol(sol, true)} SOL
        </p>
      ) : null}
      <AddressField
        id="ss-vote"
        label={t("vote")}
        placeholder={t("votePlaceholder")}
        value={vote}
        onChange={setVote}
        disabled={runner.working}
      />
      <Field
        id="ss-amount"
        label={t("amount")}
        invalid={amountError}
        message={tooLarge ? t("amountTooLarge") : amountError ? t("amountInvalid") : undefined}
      >
        <InputGroup className={cn(amountError && "border-destructive")}>
          <InputGroupInput
            id="ss-amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="1.00"
            disabled={runner.working}
            className="tabular-nums"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <InputGroupAddon align="inline-end" className="font-mono text-xs">
            SOL
            <InputGroupButton disabled={maxStake === 0n || runner.working} onClick={() => setAmount(formatSol(maxStake))}>
              {t("max")}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Field>
      {rent !== null ? <Notice tone="info">{t("rentNote", { rent: formatSol(rent, true) })}</Notice> : null}
      <WalletActionButton type="submit" hint={t("needsWallet")} disabled={runner.working || (wallet.connected && !canSubmit)}>
        {runner.working ? <Spinner /> : null}
        {runner.working ? t("staking") : t("stake")}
      </WalletActionButton>
      <TxFeedback runner={runner} />
    </form>
  );
};
