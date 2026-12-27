"use client";

import { useRef, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@sol-tools/tools/pages/types";
import { estimateUploadCostSol, uploadFile, type UploadNetwork } from "./chain";
import { Alert, AlertDescription } from "@sol-tools/tools/ui";
import { Button } from "@sol-tools/tools/ui";
import { Card } from "@sol-tools/tools/ui";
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

const detectNetwork = (endpoint: string): UploadNetwork =>
  endpoint.includes("devnet") ? "devnet" : "mainnet";

export const UploadArweavePage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [uri, setUri] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const pick = async (next: File | null) => {
    setFile(next);
    setUri("");
    setError("");
    setCost(null);
    if (!next || !wallet.connected) return;
    try {
      const network = detectNetwork(connection.rpcEndpoint);
      setCost(await estimateUploadCostSol(connection.rpcEndpoint, wallet, network, next));
    } catch (err) {
      setError(errorText(err));
    }
  };

  const upload = async () => {
    if (!file) return;
    setWorking(true);
    setError("");
    try {
      const network = detectNetwork(connection.rpcEndpoint);
      setUri(await uploadFile(connection.rpcEndpoint, wallet, network, file));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="upload-arweave">
      <p className="text-sm text-muted-foreground">
        选择图片或 JSON 文件，通过 Irys 上传到 Arweave，得到可引用的永久 URI。
      </p>
      {!wallet.connected ? (
        <Alert>
          <AlertDescription>请先连接钱包。</AlertDescription>
        </Alert>
      ) : null}
      <Card
        className="cursor-pointer border-dashed p-6 text-center text-sm text-muted-foreground shadow-none"
        onClick={() => inputRef.current?.click()}
      >
        {file ? file.name : "点击选择文件"}
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          onChange={(e) => void pick(e.target.files?.[0] ?? null)}
        />
      </Card>
      {cost != null ? <p className="text-sm text-muted-foreground">预估费用约 {cost} SOL</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={!wallet.connected || !file || working}
          onClick={() => void upload()}
        >
          {working ? <Spinner /> : null}
          {working ? "上传中…" : "上传"}
        </Button>
      </div>
      {uri ? (
        <Alert>
          <AlertDescription className="break-all">
            上传成功：
            <a className="text-primary underline-offset-4 hover:underline" href={uri} target="_blank" rel="noreferrer">
              {uri}
            </a>
          </AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};
