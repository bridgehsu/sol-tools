"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Search } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { FreezeError, buildFreezeTx, findHolderAccounts, type HolderAccount } from "./chain";
import { messages } from "./messages";
import { parseAddress } from "../../src/chain/address";
import { formatAmount } from "../../src/chain/amount";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Badge } from "../../src/shadcn/badge";
import { Button } from "../../src/shadcn/button";
import { Spinner } from "../../src/shadcn/spinner";
import { AddressField } from "../../src/ui/address-field";
import { AddressLink } from "../../src/ui/detail-list";
import { shortId, txLinks } from "../../src/ui/explorer";
import { Feedback } from "../../src/ui/feedback";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Notice } from "../../src/ui/notice";
import { TxFeedback, useTxRunner } from "../../src/ui/tx-runner";
import { WalletActionButton } from "../../src/ui/wallet-action-button";

export const FreezeAccountPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const t = useT(messages);
  const runner = useTxRunner();
  const [mintAddress, setMintAddress] = useState("");
  const [holder, setHolder] = useState("");
  const [accounts, setAccounts] = useState<HolderAccount[] | null>(null);
  const [finding, setFinding] = useState(false);
  const [findError, setFindError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const mintState = useMint(mintAddress);
  const { mint } = mintState;
  const target = parseAddress(holder);

  const authority = mint?.freezeAuthority ?? null;
  const isAuthority = authority !== null && wallet.publicKey !== null && authority.equals(wallet.publicKey);

  // 换了 Mint 或地址后，旧的查询结果不再适用
  useEffect(() => {
    setAccounts(null);
    setFindError(null);
  }, [mint?.address.toBase58(), holder]);

  const find = async () => {
    if (!mint || !target) return;
    setFinding(true);
    setFindError(null);
    try {
      setAccounts(await findHolderAccounts(connection, mint, target));
    } catch (err) {
      setAccounts(null);
      setFindError(err instanceof FreezeError ? t(err.code) : errorText(err) || t("failed"));
    } finally {
      setFinding(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!finding && !runner.working) void find();
  };

  const setFrozen = (account: HolderAccount, freeze: boolean) => {
    if (!wallet.publicKey || !mint) return;
    const owner = wallet.publicKey;
    const id = account.address.toBase58();
    setActiveId(id);
    void runner
      .run(async (send) => {
        const sigs = await send([buildFreezeTx(owner, mint, account.address, freeze)]);
        await find();
        return {
          text: t(freeze ? "frozenOk" : "thawedOk", { account: shortId(id, 6, 6) }),
          links: txLinks(connection.rpcEndpoint, sigs),
        };
      })
      .finally(() => setActiveId(null));
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="freeze-account"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <MintField
        id="fa-mint"
        value={mintAddress}
        onChange={setMintAddress}
        state={mintState}
        disabled={runner.working}
      />
      {mint && authority === null ? (
        <Notice>{t("noAuthority")}</Notice>
      ) : authority && wallet.publicKey && !isAuthority ? (
        <Notice>{t("authorityOther", { authority: shortId(authority.toBase58(), 6, 6) })}</Notice>
      ) : null}
      <AddressField
        id="fa-holder"
        label={t("holder")}
        value={holder}
        onChange={setHolder}
        hint={t("holderHint")}
        disabled={runner.working}
      />
      <Button type="submit" variant="outline" disabled={!mint || !target || finding || runner.working}>
        {finding ? <Spinner /> : <Search aria-hidden="true" />}
        {finding ? t("finding") : t("find")}
      </Button>

      {findError !== null ? (
        <Feedback tone="error" onDismiss={() => setFindError(null)}>
          {findError}
        </Feedback>
      ) : null}

      {accounts && mint ? (
        accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("none")}</p>
        ) : (
          <div className="grid gap-2">
            {accounts.map((account) => {
              const id = account.address.toBase58();
              const busy = activeId === id;
              return (
                <div key={id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
                  <div className="grid min-w-0 flex-1 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AddressLink endpoint={connection.rpcEndpoint} id={id} />
                      <Badge variant={account.frozen ? "destructive" : "outline"} className="px-1.5 py-0 text-[10px]">
                        {t(account.frozen ? "frozen" : "active")}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t("balance", { amount: formatAmount(account.amount, mint.decimals, true) })} ·{" "}
                      {t("owner", { owner: shortId(account.owner.toBase58()) })}
                    </div>
                  </div>
                  <WalletActionButton
                    size="sm"
                    variant={account.frozen ? "outline" : "destructive"}
                    hint={t("needsWallet")}
                    hintSide="left"
                    disabled={runner.working || authority === null || (wallet.publicKey !== null && !isAuthority)}
                    onClick={() => setFrozen(account, !account.frozen)}
                  >
                    {busy ? <Spinner /> : null}
                    {busy ? t("working") : t(account.frozen ? "thaw" : "freeze")}
                  </WalletActionButton>
                </div>
              );
            })}
          </div>
        )
      ) : null}
      <TxFeedback runner={runner} />
    </form>
  );
};
