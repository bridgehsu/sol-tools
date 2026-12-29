"use client";

import { useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction } from "@solana/web3.js";
import { ExternalLink, Loader2, Plus, Search, Trash2 } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import {
  AltError,
  buildCloseTx,
  buildCreateTableTx,
  buildDeactivateTx,
  buildExtendTxs,
  fetchTable,
  fetchTableAccount,
  parseAddressList,
  type TableInfo,
} from "./chain";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import { isValidAddress, parseAddress } from "../../src/chain/address";
import { shortId, explorerUrl } from "../../src/ui/explorer";
import { AddressLink, DetailList, DetailRow } from "../../src/ui/detail-list";
import { ConfirmDialog } from "../../src/ui/confirm-dialog";
import { Feedback } from "../../src/ui/feedback";
import { Field, fieldError } from "../../src/ui/field";
import { WalletActionButton } from "../../src/ui/wallet-action-button";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Button } from "../../src/shadcn/button";
import { Input } from "../../src/shadcn/input";
import { Textarea } from "../../src/shadcn/textarea";
import { Spinner } from "../../src/shadcn/spinner";

const TABLE_ID = "alt-table";
const EXTEND_ID = "alt-extend";

type Action = "create" | "extend" | "deactivate" | "close" | null;

export const AddressLookupTablePage = (_props: ToolPageProps) => {
  const t = useT(messages);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();

  const [tableInput, setTableInput] = useState("");
  const [table, setTable] = useState<TableInfo | null>(null);
  const [extendText, setExtendText] = useState("");
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<Action>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; tx?: string; table?: string } | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const tableAddress = parseAddress(tableInput);
  const invalidTableInput = tableInput.trim() !== "" && !isValidAddress(tableInput);
  const isAuthority = !!table?.authority && !!publicKey && table.authority === publicKey.toBase58();
  const canManage = !!table && !table.deactivated && isAuthority && !!publicKey;

  const sendTxs = async (txs: Transaction[], label: string): Promise<string | null> => {
    let lastSig: string | null = null;
    for (const tx of txs) {
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = blockhash;
      tx.feePayer = publicKey ?? undefined;
      const sig = await sendTransaction(tx, connection, { skipPreflight: false });
      const conf = await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
      if (conf.value.err) throw new Error(`Transaction failed: ${JSON.stringify(conf.value.err)}`);
      lastSig = sig;
    }
    return lastSig;
  };

  const runLookup = async (address: string) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      setTable(await fetchTable(connection, address));
    } catch (err) {
      setTable(null);
      setError(err instanceof AltError ? t(err.code) : errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const lookup = (e: FormEvent) => {
    e.preventDefault();
    if (tableAddress) void runLookup(tableAddress.toBase58());
  };

  const create = async () => {
    if (!publicKey) return;
    setAction("create");
    setError(null);
    try {
      const { tx, tableKey } = await buildCreateTableTx(connection, publicKey, publicKey);
      const sig = await sendTxs([tx], "create");
      setNotice({ text: t("createdOk"), tx: sig ?? undefined, table: tableKey.toBase58() });
      setTableInput(tableKey.toBase58());
      await runLookup(tableKey.toBase58());
    } catch (err) {
      setError(errorText(err));
    } finally {
      setAction(null);
    }
  };

  const extend = async () => {
    if (!publicKey || !table) return;
    const { addresses, invalid } = parseAddressList(extendText);
    if (invalid.length) {
      setError(t("invalidAddresses", { list: invalid.slice(0, 5).join(", ") }));
      return;
    }
    if (!addresses.length) return;
    setAction("extend");
    setError(null);
    try {
      const account = await fetchTableAccount(connection, table.address);
      const txs = buildExtendTxs(account, publicKey, publicKey, addresses);
      const sig = await sendTxs(txs, "extend");
      setNotice({ text: t("extendedOk", { count: addresses.length }), tx: sig ?? undefined });
      setExtendText("");
      setTable(await fetchTable(connection, table.address));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setAction(null);
    }
  };

  const deactivate = async () => {
    if (!publicKey || !table) return;
    setAction("deactivate");
    setError(null);
    try {
      const account = await fetchTableAccount(connection, table.address);
      const sig = await sendTxs([buildDeactivateTx(account, publicKey)], "deactivate");
      setNotice({ text: t("deactivatedOk"), tx: sig ?? undefined });
      setTable(await fetchTable(connection, table.address));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setAction(null);
    }
  };

  const close = async () => {
    if (!publicKey || !table) return;
    setAction("close");
    setError(null);
    try {
      const account = await fetchTableAccount(connection, table.address);
      const sig = await sendTxs([buildCloseTx(account, publicKey)], "close");
      setNotice({ text: t("closedOk"), tx: sig ?? undefined });
      setTable(null);
      setTableInput("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setAction(null);
    }
  };

  const busy = action !== null;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="address-lookup-table">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      <form noValidate onSubmit={(e) => void lookup(e)} className="grid gap-3">
        <Field id={TABLE_ID} label={t("table")} invalid={invalidTableInput} message={invalidTableInput ? t("invalidTable") : undefined}>
          <div className="flex gap-2">
            <Input
              id={TABLE_ID}
              autoComplete="off"
              spellCheck={false}
              placeholder={t("tablePlaceholder")}
              className={invalidTableInput ? fieldError : undefined}
              value={tableInput}
              onChange={(e) => {
                setTableInput(e.target.value);
                setTable(null);
                setError(null);
              }}
            />
            <Button type="submit" variant="outline" disabled={!tableAddress || loading}>
              {loading ? <Spinner /> : <Search aria-hidden="true" />}
              {t("lookup")}
            </Button>
          </div>
        </Field>
        <WalletActionButton
          variant="secondary"
          hint={t("createNeedsWallet")}
          disabled={busy}
          onClick={() => void create()}
        >
          {action === "create" ? <Spinner /> : <Plus aria-hidden="true" />}
          {action === "create" ? t("creating") : t("create")}
        </WalletActionButton>
      </form>

      {table ? (
        <section className="grid gap-4 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-mono text-sm font-medium">{shortId(table.address, 8)}</span>
              <a
                href={explorerUrl(connection.rpcEndpoint, "account", table.address)}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground"
                aria-label={t("tableLink", { id: shortId(table.address) })}
              >
                <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            </div>
            <Badge variant={table.deactivated ? "secondary" : "default"}>
              {table.deactivated ? t("statusDeactivated") : t("statusActive")}
            </Badge>
          </div>
          <DetailList>
            <DetailRow label={t("authority")}>
              {table.authority ? <AddressLink endpoint={connection.rpcEndpoint} id={table.authority} /> : t("immutable")}
            </DetailRow>
            <DetailRow label={t("slotsUsed")}>
              {table.addresses.length}
            </DetailRow>
          </DetailList>
          {table.authority && !isAuthority ? (
            <p className="text-xs text-muted-foreground">{t("authorityOther", { authority: shortId(table.authority) })}</p>
          ) : null}
          {!table.authority ? <p className="text-xs text-muted-foreground">{t("noAuthority")}</p> : null}

          {table.addresses.length ? (
            <details className="group">
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                {t("listSection")} ({table.addresses.length})
              </summary>
              <ul className="mt-2 grid max-h-48 gap-1 overflow-y-auto rounded-md bg-muted/40 p-2">
                {table.addresses.map((addr) => (
                  <li key={addr} className="font-mono text-[11px] break-all">
                    {addr}
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <p className="text-xs text-muted-foreground">{t("emptyTable")}</p>
          )}

          {canManage ? (
            <div className="grid gap-3 border-t pt-4">
              <Field id={EXTEND_ID} label={t("extendSection")}>
                <Textarea
                  id={EXTEND_ID}
                  rows={4}
                  spellCheck={false}
                  placeholder={t("extendPlaceholder")}
                  value={extendText}
                  onChange={(e) => setExtendText(e.target.value)}
                />
              </Field>
              <WalletActionButton
                variant="secondary"
                disabled={busy || !extendText.trim()}
                onClick={() => void extend()}
              >
                {action === "extend" ? <Spinner /> : <Plus aria-hidden="true" />}
                {action === "extend" ? t("extending") : t("extend")}
              </WalletActionButton>
              <div className="flex flex-wrap gap-2">
                <WalletActionButton
                  variant="outline"
                  disabled={busy}
                  onClick={() => void deactivate()}
                >
                  {action === "deactivate" ? <Spinner /> : <Loader2 aria-hidden="true" />}
                  {action === "deactivate" ? t("deactivating") : t("deactivate")}
                </WalletActionButton>
                <WalletActionButton
                  variant="destructive"
                  disabled={busy}
                  onClick={() => setConfirmClose(true)}
                >
                  <Trash2 aria-hidden="true" />
                  {t("close")}
                </WalletActionButton>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {error ? <Feedback tone="error" onDismiss={() => setError(null)}>{error}</Feedback> : null}
      {notice ? (
        <Feedback
          tone="success"
          links={[
            ...(notice.tx ? [{ label: t("txLink", { id: shortId(notice.tx) }), href: explorerUrl(connection.rpcEndpoint, "tx", notice.tx) }] : []),
            ...(notice.table ? [{ label: t("tableLink", { id: shortId(notice.table) }), href: explorerUrl(connection.rpcEndpoint, "account", notice.table) }] : []),
          ]}
          onDismiss={() => setNotice(null)}
        >
          {notice.text}
        </Feedback>
      ) : null}

      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title={t("confirmCloseTitle")}
        description={t("confirmCloseDesc")}
        confirmText={t("confirmClose")}
        destructive
        onConfirm={() => {
          setConfirmClose(false);
          void close();
        }}
      />
    </div>
  );
};
