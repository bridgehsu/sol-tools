"use client";

import { BurnTokensPage } from "./burn-tokens";
import { ClaimFeesPage } from "./claim-fees";
import { CloseEmptyAccountsPage } from "./close-empty-accounts";
import { CreateTokenPage } from "./create-token";
import { UploadArweavePage } from "./upload-arweave";
import type { ToolPageComponent } from "./types";

/** 工具 id → 独立页面组件（各工具布局不同） */
export const TOOL_PAGES: Record<string, ToolPageComponent> = {
  "close-empty-accounts": CloseEmptyAccountsPage,
  "burn-tokens": BurnTokensPage,
  "create-token": CreateTokenPage,
  "upload-arweave": UploadArweavePage,
  "claim-fees": ClaimFeesPage,
};

export const getToolPage = (
  toolId: string | null | undefined
): ToolPageComponent | null => {
  if (!toolId) return null;
  return TOOL_PAGES[toolId.trim()] ?? null;
};

export type { ToolPageComponent, ToolPageProps } from "./types";
