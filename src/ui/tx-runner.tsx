"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { Signer, Transaction } from "@solana/web3.js";
import { errorText } from "../chain/errors";
import { sendAll, type SendProgress } from "../chain/send";
import { defineMessages, useT } from "../i18n";
import type { ExplorerLink } from "./explorer";
import { Feedback } from "./feedback";

const messages = defineMessages({
  en: { failed: "Operation failed", sending: "Sending {current}/{total}…" },
  zh: { failed: "操作失败", sending: "提交中 {current}/{total}…" },
});

export type TxResult = { text: ReactNode; links?: ExplorerLink[] };

/** 依次发送并确认交易，返回签名；onSent 在每笔确认后回调 */
export type TxSend = (
  txs: Transaction[],
  options?: { signers?: Signer[]; onSent?: (signature: string, index: number) => void },
) => Promise<string[]>;

/**
 * 交易类操作的通用状态：进行中 / 多笔进度 / 错误 / 成功结果。
 * run 内抛出的异常会显示为错误提示；返回 TxResult 则显示为成功提示。
 */
export const useTxRunner = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const [progress, setProgress] = useState<SendProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TxResult | null>(null);

  const run = useCallback(
    async (task: (send: TxSend) => Promise<TxResult | void>): Promise<boolean> => {
      setError(null);
      setResult(null);
      setProgress({ current: 0, total: 0 });
      try {
        const done = await task((txs, options) =>
          sendAll(wallet, connection, txs, { ...options, onProgress: setProgress }),
        );
        if (done) setResult(done);
        return true;
      } catch (err) {
        setError(errorText(err));
        return false;
      } finally {
        setProgress(null);
      }
    },
    [connection, wallet],
  );

  const clear = useCallback(() => {
    setError(null);
    setResult(null);
  }, []);

  return {
    run,
    clear,
    working: progress !== null,
    /** 多笔交易时的进度文案，单笔时为 null（页面显示自己的「处理中」文案） */
    progressText: progress && progress.total > 1 ? t("sending", { ...progress }) : null,
    error,
    result,
    setError,
  };
};

export type TxRunner = ReturnType<typeof useTxRunner>;

/** 与 useTxRunner 配套的结果提示：失败 / 成功各一条，可手动关闭 */
export const TxFeedback = ({ runner }: { runner: TxRunner }) => {
  const t = useT(messages);
  return (
    <>
      {runner.error !== null ? (
        <Feedback tone="error" onDismiss={runner.clear}>
          {runner.error || t("failed")}
        </Feedback>
      ) : null}
      {runner.result ? (
        <Feedback tone="success" links={runner.result.links} onDismiss={runner.clear}>
          {runner.result.text}
        </Feedback>
      ) : null}
    </>
  );
};
