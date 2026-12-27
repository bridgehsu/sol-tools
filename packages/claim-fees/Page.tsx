"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@/pages/types";
import {
  ClaimFeesError,
  buildClaimTransactions,
  formatTokenAmount,
  scanWithheldFees,
  type FeeScan,
} from "./chain";
import { messages } from "./messages";
import { useT, type Translate } from "@/i18n";
import { Alert, AlertDescription } from "@/shadcn/alert";
import { Button } from "@/shadcn/button";
import { Input } from "@/shadcn/input";
import { Label } from "@/shadcn/label";
import { Spinner } from "@/shadcn/spinner";
import { WalletNotice } from "@/ui/connect-wallet";

type ToolError = { code: ClaimFeesError["code"] } | { text: string };

const toToolError = (err: unknown): ToolError => {
  if (err instanceof ClaimFeesError) return { code: err.code };
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return { text: message };
    const named = err.name.trim();
    if (named && named !== "Error") return { text: named };
  }
  return { text: String(err).trim() };
};

const renderError = (error: ToolError, t: Translate<keyof typeof messages.en>) =>
  "code" in error ? t(error.code) : error.text || t("failed");

export const ClaimFeesPage = ({ onConnectWallet }: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [mint, setMint] = useState("");
  const [scan, setScan] = useState<FeeScan | null>(null);
  const [checking, setChecking] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<ToolError | null>(null);
  const [ok, setOk] = useState("");

  const check = async () => {
    setChecking(true);
    setError(null);
    setOk("");
    setScan(null);
    try {
      setScan(await scanWithheldFees(connection, mint.trim()));
    } catch (err) {
      setError(toToolError(err));
    } finally {
      setChecking(false);
    }
  };

  const claim = async () => {
    if (!wallet.publicKey || !scan) return;
    setClaiming(true);
    setError(null);
    setOk("");
    try {
      const txs = await buildClaimTransactions(connection, wallet.publicKey, scan);
      const sigs: string[] = [];
      for (const tx of txs) {
        const sig = await wallet.sendTransaction(tx, connection);
        await connection.confirmTransaction(sig, "confirmed");
        sigs.push(sig);
      }
      setOk(t("claimedOk", { sigs: sigs.join(", ") }));
    } catch (err) {
      setError(toToolError(err));
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="claim-fees">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <WalletNotice onConnect={onConnectWallet} />
      <div className="grid max-w-lg gap-1.5">
        <Label htmlFor="cf-mint">{t("mintLabel")}</Label>
        <Input
          id="cf-mint"
          value={mint}
          placeholder={t("mintPlaceholder")}
          onChange={(e) => {
            setMint(e.target.value);
            setScan(null);
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!mint.trim() || checking} onClick={() => void check()}>
          {checking ? <Spinner /> : null}
          {checking ? t("scanning") : t("scan")}
        </Button>
        <Button
          type="button"
          disabled={!wallet.connected || !scan || scan.accounts.length === 0 || claiming}
          onClick={() => void claim()}
        >
          {claiming ? <Spinner /> : null}
          {claiming ? t("claiming") : t("claim")}
        </Button>
      </div>
      {scan ? (
        <p className="text-sm text-muted-foreground">
          {scan.accounts.length === 0
            ? t("nothing")
            : t("claimable", {
                amount: formatTokenAmount(scan.amount, scan.decimals),
                count: scan.accounts.length,
              })}
        </p>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{renderError(error, t)}</AlertDescription>
        </Alert>
      ) : null}
      {ok ? (
        <Alert>
          <AlertDescription className="break-all">{ok}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};
