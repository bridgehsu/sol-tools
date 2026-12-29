"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Droplets } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { FaucetError, requestAirdrop } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { formatSol } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Button } from "../../src/shadcn/button";
import { Label } from "../../src/shadcn/label";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressField } from "../../src/ui/address-field";
import { clusterOf, shortId, txLinks, type ExplorerLink } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { Notice } from "../../src/ui/notice";
import { Segmented } from "../../src/ui/segmented";

const AMOUNTS = ["0.5", "1", "2", "5"] as const;
type Amount = (typeof AMOUNTS)[number];

const NETWORK_NAME = { devnet: "Devnet", testnet: "Testnet", "mainnet-beta": "Mainnet" } as const;

export const DevnetFaucetPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const cluster = clusterOf(connection.rpcEndpoint);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState<Amount>("1");
  const [balance, setBalance] = useState<number | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ text: string; links: ExplorerLink[] } | null>(null);
  const [refresh, setRefresh] = useState(0);

  // 连接钱包后默认把测试币发给自己
  const walletAddress = wallet.publicKey?.toBase58();
  useEffect(() => {
    if (walletAddress) setRecipient((prev) => prev || walletAddress);
  }, [walletAddress]);

  const target = parseAddress(recipient);
  const targetKey = target?.toBase58();
  useEffect(() => {
    setBalance(null);
    if (!target) return;
    let cancelled = false;
    connection
      .getBalance(target, "confirmed")
      .then((lamports) => !cancelled && setBalance(lamports))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // target 每次渲染都是新对象，按地址文本判断
  }, [connection, targetKey, refresh]);

  const available = cluster !== "mainnet-beta";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!target || !available || working) return;
    setWorking(true);
    setError(null);
    setResult(null);
    try {
      const sig = await requestAirdrop(connection, target, Number(amount) * LAMPORTS_PER_SOL);
      setResult({
        text: t("receivedOk", { sol: amount, address: shortId(target.toBase58(), 6, 6) }),
        links: txLinks(connection.rpcEndpoint, [sig]),
      });
      setRefresh((n) => n + 1);
    } catch (err) {
      setError(err instanceof FaucetError ? t(err.code) : errorText(err) || t("failed"));
    } finally {
      setWorking(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void submit(e)}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="devnet-faucet"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">{t("network")}</span>
        <Badge variant={available ? "secondary" : "outline"}>{NETWORK_NAME[cluster]}</Badge>
      </div>
      {!available ? <Notice>{t("mainnetNote")}</Notice> : null}

      <AddressField
        id="df-recipient"
        label={t("recipient")}
        value={recipient}
        onChange={setRecipient}
        hint={balance !== null ? t("balance", { sol: formatSol(balance, true) }) : undefined}
        withMyWallet
        disabled={working}
      />
      <div className="grid gap-1.5">
        <Label>{t("amount")}</Label>
        <Segmented
          value={amount}
          onChange={setAmount}
          ariaLabel={t("amount")}
          disabled={working}
          options={AMOUNTS.map((value) => ({ value, label: `${value} SOL` }))}
        />
      </div>
      <Button type="submit" disabled={!target || !available || working}>
        {working ? <Spinner /> : <Droplets aria-hidden="true" />}
        {working ? t("requesting") : t("request", { sol: amount })}
      </Button>

      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {error}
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
