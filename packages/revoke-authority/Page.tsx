"use client";

import { useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ToolPageProps } from "../../src/pages/types";
import { AUTHORITY_KINDS, authorityOf, buildSetAuthorityTx, type AuthorityKind } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Checkbox } from "../../src/shadcn/checkbox";
import { cn } from "../../src/shadcn/cn";
import { Label } from "../../src/shadcn/label";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressField } from "../../src/ui/address-field";
import { ConfirmDialog } from "../../src/ui/confirm-dialog";
import { AddressLink } from "../../src/ui/detail-list";
import { shortId, txLinks } from "../../src/ui/explorer";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Notice } from "../../src/ui/notice";
import { Segmented } from "../../src/ui/segmented";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

type Mode = "revoke" | "transfer";

const TITLE = { mint: "mintTitle", freeze: "freezeTitle" } as const;
const DESC = { mint: "mintDesc", freeze: "freezeDesc" } as const;
const KIND = { mint: "kindMint", freeze: "kindFreeze" } as const;

export const RevokeAuthorityPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [mintAddress, setMintAddress] = useState("");
  const [selected, setSelected] = useState<AuthorityKind[]>([]);
  const [mode, setMode] = useState<Mode>("revoke");
  const [newAuthority, setNewAuthority] = useState("");
  const [confirming, setConfirming] = useState(false);
  const mintState = useMint(mintAddress);
  const { mint } = mintState;

  const owner = wallet.publicKey;
  const owned = mint && owner ? AUTHORITY_KINDS.filter((kind) => authorityOf(mint, kind)?.equals(owner)) : [];
  const ownedKey = owned.join(",");

  // Mint 或钱包变化后，默认勾选当前钱包持有的全部权限
  useEffect(() => {
    setSelected(ownedKey ? (ownedKey.split(",") as AuthorityKind[]) : []);
  }, [ownedKey, mint?.address.toBase58()]);

  const next = mode === "transfer" ? parseAddress(newAuthority) : null;
  const sameAuthority = next !== null && owner !== null && next.equals(owner);
  const ready = selected.length > 0 && (mode === "revoke" || (next !== null && !sameAuthority));
  const kindsText = selected.map((kind) => t(KIND[kind])).join(" / ");

  const submit = () => {
    if (!owner || !mint || !ready) return;
    void runner.run(async (send) => {
      const sigs = await send([buildSetAuthorityTx(owner, mint, selected, next)]);
      mintState.reload();
      return {
        text: next
          ? t("transferredOk", { address: shortId(next.toBase58(), 6, 6), kinds: kindsText })
          : t("revokedOk", { kinds: kindsText }),
        links: txLinks(connection.rpcEndpoint, sigs),
      };
    });
  };

  const toggle = (kind: AuthorityKind) =>
    setSelected((prev) => (prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="revoke-authority">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <MintField
        id="ra-mint"
        value={mintAddress}
        onChange={setMintAddress}
        state={mintState}
        disabled={runner.working}
      />

      {mint ? (
        <div className="grid gap-2">
          {AUTHORITY_KINDS.map((kind) => {
            const authority = authorityOf(mint, kind);
            const mine = owned.includes(kind);
            const checked = selected.includes(kind);
            const inputId = `ra-${kind}`;
            return (
              <label
                key={kind}
                htmlFor={inputId}
                className={cn(
                  "flex items-center gap-3 rounded-lg border bg-card p-3 transition-colors",
                  mine ? "cursor-pointer" : "cursor-default",
                  checked ? "border-primary/40 bg-primary/5" : mine && "hover:bg-foreground/[0.02]",
                )}
              >
                <Checkbox
                  id={inputId}
                  checked={checked}
                  disabled={!mine || runner.working}
                  onCheckedChange={() => toggle(kind)}
                />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-sm font-medium">{t(TITLE[kind])}</span>
                  <span className="text-xs text-muted-foreground">{t(DESC[kind])}</span>
                </span>
                {authority === null ? (
                  <Badge variant="outline" className="shrink-0 text-muted-foreground">
                    {t("revoked")}
                  </Badge>
                ) : mine ? (
                  <Badge variant="secondary" className="shrink-0">
                    {t("yours")}
                  </Badge>
                ) : (
                  <AddressLink
                    endpoint={connection.rpcEndpoint}
                    id={authority.toBase58()}
                    className="shrink-0 text-muted-foreground"
                  />
                )}
              </label>
            );
          })}
          {!owner ? (
            <Notice tone="info">{t("connectToManage")}</Notice>
          ) : owned.length === 0 ? (
            <Notice>{t("nothingOwned")}</Notice>
          ) : null}
        </div>
      ) : null}

      {mint && owned.length > 0 ? (
        <>
          <div className="grid gap-1.5">
            <Label>{t("action")}</Label>
            <Segmented
              value={mode}
              onChange={setMode}
              ariaLabel={t("action")}
              disabled={runner.working}
              options={[
                { value: "revoke", label: t("modeRevoke") },
                { value: "transfer", label: t("modeTransfer") },
              ]}
            />
          </div>
          {mode === "transfer" ? (
            <AddressField
              id="ra-new"
              label={t("newAuthority")}
              value={newAuthority}
              onChange={setNewAuthority}
              hint={sameAuthority ? t("sameAuthority") : undefined}
              disabled={runner.working}
            />
          ) : null}
        </>
      ) : null}

      <WalletActionButton
        variant={mode === "revoke" && ready ? "destructive" : "default"}
        hint={t("needsWallet")}
        disabled={runner.working || !mint || (owner !== null && !ready)}
        onClick={() => setConfirming(true)}
      >
        {runner.working ? <Spinner /> : null}
        {runner.working
          ? t("working")
          : t(mode === "revoke" ? "revoke" : "transfer", { count: selected.length })}
      </WalletActionButton>
      <TxFeedback runner={runner} />

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive={mode === "revoke"}
        title={t(mode === "revoke" ? "confirmRevokeTitle" : "confirmTransferTitle")}
        description={
          <span className="grid gap-2">
            <span>
              {mode === "revoke"
                ? t("confirmRevokeDesc")
                : t("confirmTransferDesc", { address: next ? shortId(next.toBase58(), 6, 6) : "" })}
            </span>
            <span className="rounded-md border bg-muted/40 p-2 text-xs text-foreground">
              {selected.map((kind) => t(TITLE[kind])).join(" · ")}
            </span>
          </span>
        }
        confirmText={t(mode === "revoke" ? "confirmRevoke" : "confirmTransfer")}
        onConfirm={submit}
      />
    </div>
  );
};
