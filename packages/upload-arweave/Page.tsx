"use client";

import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Check, Copy, FileJson, Upload, X } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  UploadError,
  estimateUploadCostSol,
  uploadFile,
  type UploadNetwork,
} from "./chain";
import { messages } from "./messages";
import { useT, type Translate } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import { Spinner } from "../../src/shadcn/spinner";
import { Feedback } from "../../src/ui/feedback";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type ToolError = { code: UploadError["code"] } | { text: string };

const ACCEPT = "image/*,application/json,.json";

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

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

/** 选中图片时生成预览地址，文件变化或卸载时释放 */
const usePreviewUrl = (file: File | null) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
};

export const UploadArweavePage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [cost, setCost] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [uri, setUri] = useState("");
  const [copied, setCopied] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<ToolError | null>(null);
  const preview = usePreviewUrl(file);

  useEffect(() => {
    setCost(null);
    if (!file || !wallet.connected) return;
    let cancelled = false;
    setEstimating(true);
    estimateUploadCostSol(connection.rpcEndpoint, wallet, detectNetwork(connection.rpcEndpoint), file)
      .then((sol) => !cancelled && setCost(sol))
      .catch((err) => !cancelled && setError(toToolError(err)))
      .finally(() => !cancelled && setEstimating(false));
    return () => {
      cancelled = true;
      setEstimating(false);
    };
    // wallet 对象每次渲染都会变，只在连接状态变化时重新估算
  }, [file, wallet.connected, connection.rpcEndpoint]);

  const pick = (next: File | null) => {
    setFile(next);
    setUri("");
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const openPicker = () => {
    if (!working) inputRef.current?.click();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!working) setDragging(true);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && !working) pick(dropped);
  };

  const upload = async () => {
    if (!file) return;
    setWorking(true);
    setError(null);
    setUri("");
    try {
      setUri(await uploadFile(connection.rpcEndpoint, wallet, detectNetwork(connection.rpcEndpoint), file));
    } catch (err) {
      setError(toToolError(err));
    } finally {
      setWorking(false);
    }
  };

  const copyUri = async () => {
    try {
      await navigator.clipboard.writeText(uri);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="upload-arweave">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <input
        ref={inputRef}
        className="hidden"
        type="file"
        accept={ACCEPT}
        onChange={(e) => pick(e.target.files?.[0] ?? null)}
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          {preview ? (
            <img src={preview} alt="" className="size-12 shrink-0 rounded-md border object-cover" />
          ) : (
            <div className="grid size-12 shrink-0 place-items-center rounded-md border bg-muted/40">
              <FileJson aria-hidden="true" className="size-5 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{file.name}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {formatSize(file.size)}
              {file.type ? ` · ${file.type}` : ""}
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" disabled={working} onClick={openPicker}>
            {t("replace")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            disabled={working}
            aria-label={t("remove")}
            onClick={() => pick(null)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={openPicker}
          onKeyDown={onKeyDown}
          onDragOver={onDragOver}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "grid cursor-pointer place-items-center gap-1.5 rounded-lg border border-dashed bg-card px-6 py-8 text-center transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            dragging ? "border-primary bg-primary/5" : "hover:border-foreground/30 hover:bg-foreground/[0.02]",
          )}
        >
          <Upload aria-hidden="true" className={cn("size-5", dragging ? "text-primary" : "text-muted-foreground")} />
          <span className="text-sm font-medium">{dragging ? t("dropNow") : t("pickFile")}</span>
          <span className="text-xs text-muted-foreground">{t("pickHint")}</span>
        </div>
      )}
      {file ? (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
          {estimating ? (
            <>
              <Spinner className="size-3.5" />
              {t("estimating")}
            </>
          ) : cost != null ? (
            t("cost", { sol: cost })
          ) : !wallet.connected ? (
            t("costNeedsWallet")
          ) : null}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <WalletActionButton
          hint={t("uploadNeedsWallet")}
          disabled={!file || working}
          onClick={() => void upload()}
        >
          {working ? <Spinner /> : null}
          {working ? t("uploading") : t("upload")}
        </WalletActionButton>
      </div>
      {uri ? (
        <Feedback tone="success" onDismiss={() => setUri("")}>
          <span className="block">{t("uploaded")}</span>
          <span className="mt-1.5 flex items-center gap-2">
            <a
              className="min-w-0 flex-1 break-all font-mono text-xs text-primary underline-offset-4 hover:underline"
              href={uri}
              target="_blank"
              rel="noreferrer"
            >
              {uri}
            </a>
            <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 px-2" onClick={() => void copyUri()}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? t("copied") : t("copy")}
            </Button>
          </span>
        </Feedback>
      ) : null}
      {error ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {renderError(error, t)}
        </Feedback>
      ) : null}
    </div>
  );
};
