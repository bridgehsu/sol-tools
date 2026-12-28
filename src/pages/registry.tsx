"use client";

import { BurnTokensPage } from "../../packages/burn-tokens";
import { ClaimFeesPage } from "../../packages/claim-fees";
import { CloseEmptyAccountsPage } from "../../packages/close-empty-accounts";
import { CreateTokenPage } from "../../packages/create-token";
import { SolanaPayQrPage } from "../../packages/solana-pay-qr";
import { UploadArweavePage } from "../../packages/upload-arweave";
import { LocaleProvider } from "../i18n";
import { ToolHostProvider } from "../ui/connect-wallet";
import type { ToolPageComponent, ToolPageProps } from "./types";

/**
 * 注入宿主能力：onConnectWallet / overlayInsetTop 供 WalletActionButton 等使用；
 * 传了 locale 时提供语言上下文，不传则沿用宿主外层的 LocaleProvider。
 */
const withHost = (Page: ToolPageComponent): ToolPageComponent => {
  const Hosted = (props: ToolPageProps) => {
    const page = (
      <ToolHostProvider
        onConnectWallet={props.onConnectWallet}
        overlayInsetTop={props.overlayInsetTop}
      >
        <Page {...props} />
      </ToolHostProvider>
    );
    return props.locale ? <LocaleProvider locale={props.locale}>{page}</LocaleProvider> : page;
  };
  Hosted.displayName = `Hosted(${Page.displayName ?? Page.name ?? "ToolPage"})`;
  return Hosted;
};

/** 工具 id → 独立页面组件（各工具布局不同） */
export const TOOL_PAGES: Record<string, ToolPageComponent> = {
  "close-empty-accounts": withHost(CloseEmptyAccountsPage),
  "burn-tokens": withHost(BurnTokensPage),
  "create-token": withHost(CreateTokenPage),
  "upload-arweave": withHost(UploadArweavePage),
  "claim-fees": withHost(ClaimFeesPage),
  "solana-pay-qr": withHost(SolanaPayQrPage),
};

export const getToolPage = (
  toolId: string | null | undefined
): ToolPageComponent | null => {
  if (!toolId) return null;
  return TOOL_PAGES[toolId.trim()] ?? null;
};

export type { ToolPageComponent, ToolPageProps } from "./types";
