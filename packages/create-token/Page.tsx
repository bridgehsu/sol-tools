"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@/pages/types";
import { buildCreateTokenTx } from "./chain";
import { messages } from "./messages";
import { useT } from "@/i18n";
import { Alert, AlertDescription } from "@/shadcn/alert";
import { Button } from "@/shadcn/button";
import { Input } from "@/shadcn/input";
import { Label } from "@/shadcn/label";
import { Spinner } from "@/shadcn/spinner";
import { WalletNotice } from "@/ui/connect-wallet";

const errorText = (err: unknown): string => {
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return message;
    const named = err.name.trim();
    if (named && named !== "Error") return named;
  }
  return String(err).trim();
};

export const CreateTokenPage = ({ onConnectWallet }: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [name, setName] = useState("My Token");
  const [symbol, setSymbol] = useState("TKN");
  const [decimals, setDecimals] = useState("9");
  const [supply, setSupply] = useState("1000000");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState("");

  const create = async () => {
    if (!wallet.publicKey) return;
    const dec = Number(decimals);
    const qty = Number(supply);
    if (!Number.isInteger(dec) || dec < 0 || dec > 9) {
      setError(t("decimalsInvalid"));
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setError(t("supplyInvalid"));
      return;
    }
    setWorking(true);
    setError(null);
    setOk("");
    try {
      const { tx, mint } = await buildCreateTokenTx(connection, wallet.publicKey, {
        decimals: dec,
        supply: qty,
      });
      const sig = await wallet.sendTransaction(tx, connection, { signers: [mint] });
      await connection.confirmTransaction(sig, "confirmed");
      setOk(t("createdOk", { name, symbol, mint: mint.publicKey.toBase58(), sig }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="create-token">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <WalletNotice onConnect={onConnectWallet} />
      <div className="grid max-w-lg gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="ct-name">{t("name")}</Label>
          <Input id="ct-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ct-symbol">{t("symbol")}</Label>
          <Input id="ct-symbol" value={symbol} onChange={(e) => setSymbol(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ct-decimals">{t("decimals")}</Label>
          <Input id="ct-decimals" value={decimals} onChange={(e) => setDecimals(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ct-supply">{t("supply")}</Label>
          <Input id="ct-supply" value={supply} onChange={(e) => setSupply(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!wallet.connected || working} onClick={() => void create()}>
          {working ? <Spinner /> : null}
          {working ? t("creating") : t("create")}
        </Button>
      </div>
      {error !== null ? (
        <Alert variant="destructive">
          <AlertDescription>{error || t("failed")}</AlertDescription>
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
