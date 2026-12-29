"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { RefreshCw } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { estimateFeeLamports, fetchFeePercentiles, lamportsToSol, type FeePercentiles } from "./chain";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { cn } from "../../src/shadcn/cn";
import { Input } from "../../src/shadcn/input";
import { Label } from "../../src/shadcn/label";
import { Skeleton } from "../../src/shadcn/skeleton";
import { Spinner } from "../../src/shadcn/spinner";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";
import { Field, fieldError } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";

const TIERS: { key: keyof Pick<FeePercentiles, "p25" | "p50" | "p75" | "p95" | "p99">; label: "p25" | "p50" | "p75" | "p95" | "p99" }[] = [
  { key: "p25", label: "p25" },
  { key: "p50", label: "p50" },
  { key: "p75", label: "p75" },
  { key: "p95", label: "p95" },
  { key: "p99", label: "p99" },
];

export const PriorityFeesPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [fees, setFees] = useState<FeePercentiles | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cu, setCu] = useState("400000");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFees(await fetchFeePercentiles(connection));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [connection]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const cuValue = Number(cu.replace(/[,\s]/g, ""));
  const cuValid = Number.isInteger(cuValue) && cuValue > 0 && cuValue <= 1_400_000;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="priority-fees">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
          {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
          {loading ? t("loading") : t("refresh")}
        </Button>
        {fees ? (
          <span className="text-xs text-muted-foreground">
            {t("slots")}: {fees.slots.toLocaleString("en-US")}
          </span>
        ) : null}
      </div>

      {error !== null ? (
        <Feedback tone="error" onDismiss={() => setError(null)}>
          {error || t("failed")}
        </Feedback>
      ) : null}

      {fees === null && loading ? (
        <div className="grid gap-2" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : fees ? (
        <div className="grid gap-2">
          {TIERS.map(({ key, label }) => {
            const fee = fees[key];
            const lamports = cuValid ? estimateFeeLamports(fee, cuValue) : 0;
            return (
              <div key={key} className="flex items-center gap-3 rounded-lg border bg-card p-3">
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-sm font-medium">{t(label)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {t("perCu", { fee: fee.toLocaleString("en-US") })}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold tabular-nums">
                    {cuValid ? lamportsToSol(lamports) : "—"} SOL
                  </div>
                  <div className="text-[10px] text-muted-foreground">{t("costLabel")}</div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <Field
        id="pf-cu"
        label={t("cuLabel")}
        invalid={!cuValid}
        message={cuValid ? t("cuHint") : undefined}
      >
        <Input
          id="pf-cu"
          inputMode="numeric"
          autoComplete="off"
          className={cn("tabular-nums", !cuValid && fieldError)}
          value={cu}
          onChange={(e) => setCu(e.target.value)}
        />
      </Field>

      <Notice tone="info">{t("note")}</Notice>
    </div>
  );
};
