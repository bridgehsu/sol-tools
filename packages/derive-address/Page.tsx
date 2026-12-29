"use client";

import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { DeriveError, deriveAtaFromMint, derivePda, parseSeeds } from "./chain";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { Label } from "../../src/shadcn/label";
import { Textarea } from "../../src/shadcn/textarea";
import { AddressField } from "../../src/ui/address-field";
import { CopyButton } from "../../src/ui/copy-button";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { Field } from "../../src/ui/field";
import { MintField, useMint } from "../../src/ui/mint-field";
import { Segmented } from "../../src/ui/segmented";
import { Spinner } from "../../src/shadcn/spinner";

type Mode = "ata" | "pda";

export const DeriveAddressPage = (_props: ToolPageProps) => {
  const t = useT(messages);
  const [mode, setMode] = useState<Mode>("ata");
  const [owner, setOwner] = useState("");
  const [mintAddress, setMintAddress] = useState("");
  const mintState = useMint(mode === "ata" ? mintAddress : "");
  const [programId, setProgramId] = useState("");
  const [seedsText, setSeedsText] = useState("");
  const [result, setResult] = useState<{ title: string; address: string; extra?: { label: string; value: string } } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const mint = mintState.mint;
  const mintReady = mode !== "ata" || mint !== null;

  const run = async (e: FormEvent) => {
    e.preventDefault();
    if (!mintReady || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      if (mode === "ata") {
        if (!mint) return;
        const ata = deriveAtaFromMint(mint, owner);
        setResult({ title: t("result"), address: ata, extra: { label: t("program"), value: mint.isToken2022 ? "Token-2022" : "SPL Token" } });
      } else {
        const seeds = parseSeeds(seedsText);
        if (seeds.length === 0) {
          setError(t("noSeeds"));
          return;
        }
        const pda = derivePda(programId, seeds);
        if (!pda) {
          setError(t("seedInvalid"));
          return;
        }
        setResult({ title: t("pdaResult"), address: pda.address, extra: { label: t("bump"), value: String(pda.bump) } });
      }
    } catch (err) {
      setError(err instanceof DeriveError ? t(err.code) : errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const canRun = mode === "ata" ? mint !== null && owner.trim() !== "" : programId.trim() !== "" && seedsText.trim() !== "";

  return (
    <form
      noValidate
      onSubmit={(e) => void run(e)}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="derive-address"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="grid gap-1.5">
        <Label>{t("mode")}</Label>
        <Segmented
          value={mode}
          onChange={setMode}
          ariaLabel={t("mode")}
          options={[
            { value: "ata", label: t("modeAta") },
            { value: "pda", label: t("modePda") },
          ]}
        />
      </div>

      {mode === "ata" ? (
        <>
          <AddressField id="da-owner" label={t("owner")} value={owner} onChange={setOwner} withMyWallet />
          <MintField id="da-mint" value={mintAddress} onChange={setMintAddress} state={mintState} label={t("mint")} />
        </>
      ) : (
        <>
          <AddressField id="da-program" label={t("programId")} value={programId} onChange={setProgramId} />
          <Field id="da-seeds" label={t("seeds")} message={t("seedsHint")}>
            <Textarea
              id="da-seeds"
              rows={4}
              spellCheck={false}
              className="font-mono text-[13px]"
              value={seedsText}
              onChange={(e) => setSeedsText(e.target.value)}
            />
          </Field>
        </>
      )}

      <div>
        <Button type="submit" disabled={!canRun || busy || (mode === "ata" && mintState.loading)}>
          {busy ? <Spinner /> : <Search aria-hidden="true" />}
          {busy ? t("deriving") : t("derive")}
        </Button>
      </div>

      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {error}
        </Feedback>
      ) : null}

      {result ? (
        <section className="grid gap-2 rounded-xl border p-4">
          <DetailList>
            <DetailRow label={result.title}>
              <span className="break-all font-mono text-xs">{result.address}</span>
            </DetailRow>
            {result.extra ? <DetailRow label={result.extra.label}>{result.extra.value}</DetailRow> : null}
            <DetailRow label={t("copy")}>
              <CopyButton value={result.address} label={null} size="icon" className="size-8" />
            </DetailRow>
          </DetailList>
        </section>
      ) : null}
    </form>
  );
};
