"use client";

import { useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { estimateAttempts, normalizePattern, searchVanity, type VanityMatch } from "./chain";
import { messages } from "./messages";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { Input } from "../../src/shadcn/input";
import { Label } from "../../src/shadcn/label";
import { Switch } from "../../src/shadcn/switch";
import { downloadText } from "../../src/ui/download";
import { decodeBase58 } from "../../src/chain/base58";
import { CopyButton } from "../../src/ui/copy-button";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { Field, fieldError } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";

export const VanityAddressPage = (_props: ToolPageProps) => {
  const t = useT(messages);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [searching, setSearching] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [match, setMatch] = useState<VanityMatch | null>(null);
  const [showKey, setShowKey] = useState(false);
  const cancelRef = useRef(false);

  const norm = (v: string) => {
    const n = normalizePattern(v);
    return n === null ? null : n;
  };
  const p = norm(prefix);
  const s = norm(suffix);
  const invalid = p === null || s === null;
  const patternLen = (p?.length ?? 0) + (s?.length ?? 0);
  const hasPattern = patternLen > 0 && !invalid;
  const tooLong = patternLen > 6;

  const start = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasPattern || tooLong || searching) return;
    cancelRef.current = false;
    setSearching(true);
    setAttempts(0);
    setMatch(null);
    const found = await searchVanity({
      prefix: p ?? "",
      suffix: s ?? "",
      caseSensitive,
      onProgress: setAttempts,
      isCancelled: () => cancelRef.current,
    });
    setSearching(false);
    if (found) {
      setMatch(found);
    }
  };

  const stop = () => {
    cancelRef.current = true;
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void start(e)}
      className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4"
      data-tool-id="vanity-address"
    >
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="va-prefix" label={t("prefix")} invalid={p === null} message={p === null ? t("invalidChars") : undefined}>
          <Input
            id="va-prefix"
            autoComplete="off"
            spellCheck={false}
            placeholder={t("prefixPlaceholder")}
            className={p === null ? fieldError : undefined}
            value={prefix}
            onChange={(e) => {
              setPrefix(e.target.value);
              setMatch(null);
            }}
          />
        </Field>
        <Field id="va-suffix" label={t("suffix")} invalid={s === null} message={s === null ? t("invalidChars") : undefined}>
          <Input
            id="va-suffix"
            autoComplete="off"
            spellCheck={false}
            placeholder={t("suffixPlaceholder")}
            className={s === null ? fieldError : undefined}
            value={suffix}
            onChange={(e) => {
              setSuffix(e.target.value);
              setMatch(null);
            }}
          />
        </Field>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
        <Label htmlFor="va-case" className="cursor-pointer">
          {t("caseSensitive")}
        </Label>
        <Switch id="va-case" checked={caseSensitive} onCheckedChange={setCaseSensitive} />
      </div>
      {hasPattern ? (
        <p className="text-xs text-muted-foreground">
          {tooLong ? t("tooLong") : t("difficulty", { attempts: estimateAttempts(patternLen).toLocaleString("en-US"), length: patternLen })}
        </p>
      ) : null}
      {!hasPattern && !invalid ? <p className="text-xs text-muted-foreground">{t("needPattern")}</p> : null}

      <div className="flex gap-2">
        {searching ? (
          <Button type="button" variant="outline" onClick={stop}>
            {t("stop")}
          </Button>
        ) : (
          <Button type="submit" disabled={!hasPattern || tooLong}>
            {t("start")}
          </Button>
        )}
        {searching ? (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
            {t("searching")} {t("attempts", { attempts: attempts.toLocaleString("en-US") })}
          </span>
        ) : null}
      </div>

      {match ? (
        <section className="grid gap-3 rounded-xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card p-4">
          <span className="text-sm font-semibold">{t("foundTitle")}</span>
          <DetailList>
            <DetailRow label={t("address")}>
              <span className="break-all font-mono text-xs">{match.address}</span>
            </DetailRow>
          </DetailList>
          <div className="flex flex-wrap gap-2">
            <CopyButton value={match.address} label={t("copyAddress")} />
            <Button type="button" variant="outline" size="sm" onClick={() => downloadText(JSON.stringify({
              publicKey: match.address,
              secretKey: Array.from(decodeBase58(match.secretKey) ?? []),
            }), `${match.address.slice(0, 8)}-keypair.json`, "application/json")}>
              {t("exportJson")}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowKey((v) => !v)}>
              {showKey ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              {showKey ? t("hideKey") : t("showKey")}
            </Button>
          </div>
          {showKey ? (
            <div className="flex items-start gap-2">
              <code className="min-w-0 flex-1 break-all rounded-md bg-muted px-2 py-1.5 font-mono text-[11px]">
                {match.secretKey}
              </code>
              <CopyButton value={match.secretKey} label={null} size="icon" className="size-8 shrink-0" />
            </div>
          ) : null}
          <Notice>{t("warning")}</Notice>
        </section>
      ) : null}
    </form>
  );
};
