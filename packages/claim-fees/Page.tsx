"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@sol-tools/tools/pages/types";
import {
  buildClaimTransactions,
  formatTokenAmount,
  scanWithheldFees,
  type FeeScan,
} from "./chain";
import { Alert, AlertDescription } from "@sol-tools/tools/ui";
import { Button } from "@sol-tools/tools/ui";
import { Input } from "@sol-tools/tools/ui";
import { Label } from "@sol-tools/tools/ui";
import { Spinner } from "@sol-tools/tools/ui";

const errorText = (err: unknown): string => {
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return message;
    const named = err.name.trim();
    if (named && named !== "Error") return named;
  }
  const text = String(err).trim();
  return text || "操作失败";
};

export const ClaimFeesPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [mint, setMint] = useState("");
  const [scan, setScan] = useState<FeeScan | null>(null);
  const [checking, setChecking] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const check = async () => {
    setChecking(true);
    setError("");
    setOk("");
    setScan(null);
    try {
      const next = await scanWithheldFees(connection, mint.trim());
      setScan(next);
      if (next.accounts.length === 0) {
        setOk("没有可领取的预扣费用。");
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setChecking(false);
    }
  };

  const claim = async () => {
    if (!wallet.publicKey || !scan) return;
    setClaiming(true);
    setError("");
    setOk("");
    try {
      const txs = await buildClaimTransactions(connection, wallet.publicKey, scan);
      const sigs: string[] = [];
      for (const tx of txs) {
        const sig = await wallet.sendTransaction(tx, connection);
        await connection.confirmTransaction(sig, "confirmed");
        sigs.push(sig);
      }
      setOk(`已领取预扣费用。签名：${sigs.join(", ")}`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="claim-fees">
      <p className="text-sm text-muted-foreground">
        输入 Token-2022 Mint 地址，扫描账户中的 withheld 转账费并领取到当前钱包。
      </p>
      {!wallet.connected ? (
        <Alert>
          <AlertDescription>请先连接钱包。</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid max-w-lg gap-1.5">
        <Label htmlFor="cf-mint">Token Mint</Label>
        <Input
          id="cf-mint"
          value={mint}
          placeholder="Token-2022 mint address"
          onChange={(e) => {
            setMint(e.target.value);
            setScan(null);
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!mint.trim() || checking} onClick={() => void check()}>
          {checking ? <Spinner /> : null}
          {checking ? "扫描中…" : "扫描费用"}
        </Button>
        <Button
          type="button"
          disabled={!wallet.connected || !scan || scan.accounts.length === 0 || claiming}
          onClick={() => void claim()}
        >
          {claiming ? <Spinner /> : null}
          {claiming ? "领取中…" : "领取费用"}
        </Button>
      </div>
      {scan ? (
        <p className="text-sm text-muted-foreground">
          {scan.accounts.length === 0
            ? "没有可领取的预扣费用。"
            : `可领取 ${formatTokenAmount(scan.amount, scan.decimals)}，涉及 ${scan.accounts.length} 个账户。`}
        </p>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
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
