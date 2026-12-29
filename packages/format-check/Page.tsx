"use client";

import { useState, type FormEvent } from "react";
import type { ToolPageProps } from "../../src/pages/types";
import { checkFormat, type FormatResult } from "./chain";
import { messages } from "./messages";
import { useT } from "../../src/i18n";
import { Button } from "../../src/shadcn/button";
import { Textarea } from "../../src/shadcn/textarea";
import { DetailList, DetailRow } from "../../src/ui/detail-list";
import { Field } from "../../src/ui/field";
import { Notice } from "../../src/ui/notice";

export const FormatCheckPage = (_props: ToolPageProps) => {
  const t = useT(messages);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<FormatResult | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setResult(checkFormat(value));
  };

  const label =
    result?.kind === "address"
      ? t("address")
      : result?.kind === "signature"
        ? t("signature")
        : result?.kind === "transaction"
          ? t("transaction")
          : t("unknown");

  return (
    <form noValidate onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-tool-id="format-check">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <Field id="fc-input" label={t("input")}>
        <Textarea
          id="fc-input"
          rows={5}
          spellCheck={false}
          placeholder={t("placeholder")}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setResult(null);
          }}
        />
      </Field>
      <Button type="submit" disabled={!value.trim()}>
        {t("check")}
      </Button>
      {result ? (
        result.ok ? (
          <DetailList>
            <DetailRow label={t("kind")}>{label}</DetailRow>
            <DetailRow label={t("detail")}>{result.detail}</DetailRow>
          </DetailList>
        ) : (
          <Notice tone="warning">{label}</Notice>
        )
      ) : null}
    </form>
  );
};
