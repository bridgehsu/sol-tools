"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "@sol-tools/tools/pages/types";
import {
  buildCloseTransactions,
  lamportsToSol,
  listEmptyAccounts,
  type EmptyAccount,
} from "./chain";
import { Alert, AlertDescription } from "@sol-tools/tools/ui";
import { Button } from "@sol-tools/tools/ui";
import { Card } from "@sol-tools/tools/ui";
import { Checkbox } from "@sol-tools/tools/ui";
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

export const CloseEmptyAccountsPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [rows, setRows] = useState<EmptyAccount[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const refresh = useCallback(async () => {
    if (!wallet.publicKey) {
      setRows([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const next = await listEmptyAccounts(connection, wallet.publicKey);
      setRows(next);
      setSelected([]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [connection, wallet.publicKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const closeRows = async (targets: EmptyAccount[]) => {
    if (!wallet.publicKey || !wallet.sendTransaction) return;
    if (targets.length === 0) {
      setError("请先勾选要关闭的空账户");
      return;
    }
    setWorking(true);
    setError("");
    setOk("");
    try {
      const txs = buildCloseTransactions(wallet.publicKey, targets);
      const sigs: string[] = [];
      for (const tx of txs) {
        const sig = await wallet.sendTransaction(tx, connection);
        await connection.confirmTransaction(sig, "confirmed");
        sigs.push(sig);
      }
      setOk(`已关闭 ${targets.length} 个账户。签名：${sigs.join(", ")}`);
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setWorking(false);
    }
  };

  const selectedRows = rows.filter((r) => selected.includes(r.account.toBase58()));
  const reclaim = selectedRows.reduce((sum, r) => sum + r.lamports, 0);

  return (
    <div className="flex min-w-0 flex-col gap-3" data-tool-id="close-empty-accounts">
      <p className="text-sm text-muted-foreground">
        扫描钱包下余额为 0 的 SPL / Token-2022 账户，关闭后回收租金。
      </p>
      {!wallet.connected ? (
        <Alert>
          <AlertDescription>请先连接钱包。</AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void refresh()}
              disabled={loading || working}
            >
              {loading ? <Spinner /> : null}
              {loading ? "扫描中…" : "重新扫描"}
            </Button>
            <Button
              type="button"
              disabled={working || selectedRows.length === 0}
              onClick={() => void closeRows(selectedRows)}
            >
              {working ? <Spinner /> : null}
              {working ? "关闭中…" : `关闭所选（${selectedRows.length}）`}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={working || rows.length === 0}
              onClick={() => void closeRows(rows)}
            >
              关闭全部
            </Button>
          </div>
          {selectedRows.length > 0 ? (
            <p className="text-sm text-muted-foreground">预计回收约 {lamportsToSol(reclaim)} SOL</p>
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
          {!loading && rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">没有可关闭的空账户。</p>
          ) : (
            <div className="grid gap-2">
              {rows.map((row) => {
                const id = row.account.toBase58();
                return (
                  <Card key={id} className="flex items-center gap-3 p-3 shadow-none">
                    <Checkbox
                      checked={selected.includes(id)}
                      onCheckedChange={() => toggle(id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="break-all font-mono text-xs">{row.mint}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {id.slice(0, 4)}…{id.slice(-4)} · {lamportsToSol(row.lamports)} SOL
                      </div>
                    </div>
                    <a
                      className="text-sm text-primary underline-offset-4 hover:underline"
                      href={`https://solscan.io/token/${row.mint}?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      查看
                    </a>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
