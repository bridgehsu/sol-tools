"use client";

import { useState } from "react";
import type { ToolPageProps } from "../../src/pages/types";
import { messages } from "./messages";
import { formatAmount, LAMPORTS, U64_MAX } from "../../src/chain/amount";
import { useT } from "../../src/i18n";
import { Input } from "../../src/shadcn/input";
import { Field } from "../../src/ui/field";

/** 允许 0；非法时返回 null */
const parseSol = (value: string): bigint | null => {
  const match = /^(\d+)(?:\.(\d*))?$/.exec(value.replace(/[,\s_]/g, ""));
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  if (fraction.length > 9) return null;
  const amount = BigInt(whole) * BigInt(LAMPORTS) + BigInt(fraction.padEnd(9, "0") || "0");
  return amount <= U64_MAX ? amount : null;
};

const parseLamports = (value: string): bigint | null => {
  const text = value.replace(/[,\s_]/g, "");
  if (!/^\d+$/.test(text)) return null;
  const amount = BigInt(text);
  return amount <= U64_MAX ? amount : null;
};

export const SolConvertPage = (_props: ToolPageProps) => {
  const t = useT(messages);
  const [sol, setSol] = useState("1");
  const [lamports, setLamports] = useState(String(LAMPORTS));
  const [solError, setSolError] = useState(false);
  const [lamportsError, setLamportsError] = useState(false);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="sol-convert">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <Field id="sc-sol" label={t("sol")} invalid={solError} message={solError ? t("invalidSol") : undefined}>
        <Input
          id="sc-sol"
          inputMode="decimal"
          autoComplete="off"
          className="tabular-nums"
          value={sol}
          onChange={(e) => {
            const next = e.target.value;
            setSol(next);
            const parsed = parseSol(next);
            setSolError(next.trim() !== "" && parsed === null);
            if (parsed !== null) {
              setLamports(parsed.toString());
              setLamportsError(false);
            }
          }}
        />
      </Field>
      <Field
        id="sc-lamports"
        label={t("lamports")}
        invalid={lamportsError}
        message={lamportsError ? t("invalidLamports") : undefined}
      >
        <Input
          id="sc-lamports"
          inputMode="numeric"
          autoComplete="off"
          className="tabular-nums"
          value={lamports}
          onChange={(e) => {
            const next = e.target.value;
            setLamports(next);
            const parsed = parseLamports(next);
            setLamportsError(next.trim() !== "" && parsed === null);
            if (parsed !== null) {
              setSol(formatAmount(parsed, 9));
              setSolError(false);
            }
          }}
        />
      </Field>
    </div>
  );
};
