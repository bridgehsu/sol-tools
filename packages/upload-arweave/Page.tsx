"use client";

import { useRef, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@/pages/types";
import {
  UploadError,
  estimateUploadCostSol,
  uploadFile,
  type UploadNetwork,
} from "./chain";
import { messages } from "./messages";
import { useT, type Translate } from "@/i18n";
import { Alert, AlertDescription } from "@/shadcn/alert";
import { Button } from "@/shadcn/button";
import { Card } from "@/shadcn/card";
import { Spinner } from "@/shadcn/spinner";
import { WalletNotice } from "@/ui/connect-wallet";

type ToolError = { code: UploadError["code"] } | { text: string };

const toToolError = (err: unknown): ToolError => {
  if (err instanceof UploadError) return { code: err.code };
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

const detectNetwork = (endpoint: string): UploadNetwork =>
  endpoint.includes("devnet") ? "devnet" : "mainnet";

export const UploadArweavePage = ({ onConnectWallet }: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [uri, setUri] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<ToolError | null>(null);

  const pick = async (next: File | null) => {
    setFile(next);
    setUri("");
    setError(null);
    setCost(null);
    if (!next || !wallet.connected) return;
    try {
      const network = detectNetwork(connection.rpcEndpoint);
      setCost(await estimateUploadCostSol(connection.rpcEndpoint, wallet, network, next));
    } catch (err) {
      setError(toToolError(err));
    }
  };

  const upload = async () => {
    if (!file) return;
    setWorking(true);
    setError(null);
    try {
      const network = detectNetwork(connection.rpcEndpoint);
      setUri(await uploadFile(connection.rpcEndpoint, wallet, network, file));
    } catch (err) {
      setError(toToolError(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="upload-arweave">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <WalletNotice onConnect={onConnectWallet} />
      <Card
        className="cursor-pointer border-dashed p-6 text-center text-sm text-muted-foreground shadow-none"
        onClick={() => inputRef.current?.click()}
      >
        {file ? file.name : t("pickFile")}
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          onChange={(e) => void pick(e.target.files?.[0] ?? null)}
        />
      </Card>
      {cost != null ? (
        <p className="text-sm text-muted-foreground">{t("cost", { sol: cost })}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={!wallet.connected || !file || working}
          onClick={() => void upload()}
        >
          {working ? <Spinner /> : null}
          {working ? t("uploading") : t("upload")}
        </Button>
      </div>
      {uri ? (
        <Alert>
          <AlertDescription className="break-all">
            {t("uploaded")}
            <a className="text-primary underline-offset-4 hover:underline" href={uri} target="_blank" rel="noreferrer">
              {uri}
            </a>
          </AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{renderError(error, t)}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};
