"use client";

import { BurnTokensPage } from "../../packages/burn-tokens";
import { ClaimFeesPage } from "../../packages/claim-fees";
import { CloseEmptyAccountsPage } from "../../packages/close-empty-accounts";
import { CreateTokenPage } from "../../packages/create-token";
import { UploadArweavePage } from "../../packages/upload-arweave";
import { LocaleProvider } from "@/i18n";
import type { ToolPageComponent, ToolPageProps } from "./types";

/** 传了 locale 时为该工具页提供语言上下文；不传则沿用宿主外层的 LocaleProvider */
const withLocale = (Page: ToolPageComponent): ToolPageComponent => {
  const Localized = (props: ToolPageProps) =>
    props.locale ? (
      <LocaleProvider locale={props.locale}>
        <Page {...props} />
      </LocaleProvider>
    ) : (
      <Page {...props} />
    );
  Localized.displayName = `Localized(${Page.displayName ?? Page.name ?? "ToolPage"})`;
  return Localized;
};

/** 工具 id → 独立页面组件（各工具布局不同） */
export const TOOL_PAGES: Record<string, ToolPageComponent> = {
  "close-empty-accounts": withLocale(CloseEmptyAccountsPage),
  "burn-tokens": withLocale(BurnTokensPage),
  "create-token": withLocale(CreateTokenPage),
  "upload-arweave": withLocale(UploadArweavePage),
  "claim-fees": withLocale(ClaimFeesPage),
};

export const getToolPage = (
  toolId: string | null | undefined
): ToolPageComponent | null => {
  if (!toolId) return null;
  return TOOL_PAGES[toolId.trim()] ?? null;
};

export type { ToolPageComponent, ToolPageProps } from "./types";
