"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@sol-tools/tools/pages/types";
import { buildCreateTokenTx } from "./chain";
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

export const CreateTokenPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [name, setName] = useState("My Token");
  const [symbol, setSymbol] = useState("TKN");
  const [decimals, setDecimals] = useState("9");
  const [supply, setSupply] = useState("1000000");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const create = async () => {
    if (!wallet.publicKey) return;
    const dec = Number(decimals);
    const qty = Number(supply);
    if (!Number.isInteger(dec) || dec < 0 || dec > 9) {
      setError("精度需为 0–9 的整数");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setError("供应量需大于 0");
      return;
    }
    setWorking(true);
    setError("");
    setOk("");
    try {
      const { tx, mint } = await buildCreateTokenTx(connection, wallet.publicKey, {
        decimals: dec,
        supply: qty,
      });
      const sig = await wallet.sendTransaction(tx, connection, { signers: [mint] });
      await connection.confirmTransaction(sig, "confirmed");
      setOk(
        `已创建 ${name} (${symbol})。Mint：${mint.publicKey.toBase58()}。签名：${sig}`
      );
    } catch (err) {
      setError(errorText(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="create-token">
      <p className="text-sm text-muted-foreground">
        填写精度与初始供应量，连接钱包后创建 SPL Token 并铸造到你的账户。
      </p>
      {!wallet.connected ? (
        <Alert>
          <AlertDescription>请先连接钱包。</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid max-w-lg gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="ct-name">名称</Label>
          <Input id="ct-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ct-symbol">符号</Label>
          <Input id="ct-symbol" value={symbol} onChange={(e) => setSymbol(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ct-decimals">精度</Label>
          <Input id="ct-decimals" value={decimals} onChange={(e) => setDecimals(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ct-supply">初始供应量</Label>
          <Input id="ct-supply" value={supply} onChange={(e) => setSupply(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!wallet.connected || working} onClick={() => void create()}>
          {working ? <Spinner /> : null}
          {working ? "创建中…" : "创建 Token"}
        </Button>
      </div>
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
