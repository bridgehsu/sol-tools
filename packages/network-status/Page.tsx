"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { RefreshCw } from "lucide-react";
import type { ToolPageProps } from "../../src/pages/types";
import { fetchNetworkStatus, type NetworkStatus } from "./chain";
import { messages } from "./messages";
import { errorText } from "../../src/chain/errors";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { Spinner } from "../../src/shadcn/spinner";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { Feedback } from "../../src/ui/feedback";

export const NetworkStatusPage = (_props: ToolPageProps) => {
  const { connection } = useConnection();
  const t = useT(messages);
  const [status, setStatus] = useState<NetworkStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStatus(await fetchNetworkStatus(connection));
    } catch (err) {
      setError(errorText(err) || t("failed"));
    } finally {
      setLoading(false);
    }
  }, [connection, t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="network-status">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <Button type="button" variant="outline" className="w-fit" disabled={loading} onClick={() => void refresh()}>
        {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
        {t("refresh")}
      </Button>
      {error ? <Feedback tone="error">{error}</Feedback> : null}
      {status ? (
        <DetailList>
          <DetailRow label={t("slot")}>{status.slot.toLocaleString()}</DetailRow>
          <DetailRow label={t("blockHeight")}>{status.blockHeight.toLocaleString()}</DetailRow>
          <DetailRow label={t("epoch")}>{status.epoch}</DetailRow>
          <DetailRow label={t("progress")}>{status.epochProgress}</DetailRow>
          <DetailRow label={t("tps")}>{status.tps ?? t("unknown")}</DetailRow>
          <DetailRow label={t("version")}>{status.version}</DetailRow>
          <DetailRow label={t("fee")}>
            {status.priorityFee === null ? t("unknown") : t("feeUnit", { fee: status.priorityFee })}
          </DetailRow>
        </DetailList>
      ) : null}
    </div>
  );
};
