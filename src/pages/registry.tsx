"use client";

import { AccountLookupPage } from "../../packages/account-lookup";
import { AddressLookupTablePage } from "../../packages/address-lookup-table";
import { BurnTokensPage } from "../../packages/burn-tokens";
import { ClaimFeesPage } from "../../packages/claim-fees";
import { CloseEmptyAccountsPage } from "../../packages/close-empty-accounts";
import { CreateToken2022Page } from "../../packages/create-token-2022";
import { CreateTokenPage } from "../../packages/create-token";
import { DeriveAddressPage } from "../../packages/derive-address";
import { DevnetFaucetPage } from "../../packages/devnet-faucet";
import { FormatCheckPage } from "../../packages/format-check";
import { FreezeAccountPage } from "../../packages/freeze-account";
import { HolderSnapshotPage } from "../../packages/holder-snapshot";
import { MintTokensPage } from "../../packages/mint-tokens";
import { MultiSenderPage } from "../../packages/multi-sender";
import { NetworkStatusPage } from "../../packages/network-status";
import { PriorityFeesPage } from "../../packages/priority-fees";
import { RevokeAuthorityPage } from "../../packages/revoke-authority";
import { RevokeDelegatesPage } from "../../packages/revoke-delegates";
import { SendMemoPage } from "../../packages/send-memo";
import { SignMessagePage } from "../../packages/sign-message";
import { SolConvertPage } from "../../packages/sol-convert";
import { SolanaPayQrPage } from "../../packages/solana-pay-qr";
import { StakeAccountsPage } from "../../packages/stake-accounts";
import { StakeSolPage } from "../../packages/stake-sol";
import { TokenInspectorPage } from "../../packages/token-inspector";
import { TokenMetadataPage } from "../../packages/token-metadata";
import { TransferPage } from "../../packages/transfer";
import { TxInspectorPage } from "../../packages/tx-inspector";
import { TxLookupPage } from "../../packages/tx-lookup";
import { UploadArweavePage } from "../../packages/upload-arweave";
import { VanityAddressPage } from "../../packages/vanity-address";
import { WalletHoldingsPage } from "../../packages/wallet-holdings";
import { WrapSolPage } from "../../packages/wrap-sol";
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
  "account-lookup": withHost(AccountLookupPage),
  "address-lookup-table": withHost(AddressLookupTablePage),
  "burn-tokens": withHost(BurnTokensPage),
  "claim-fees": withHost(ClaimFeesPage),
  "close-empty-accounts": withHost(CloseEmptyAccountsPage),
  "create-token": withHost(CreateTokenPage),
  "create-token-2022": withHost(CreateToken2022Page),
  "derive-address": withHost(DeriveAddressPage),
  "devnet-faucet": withHost(DevnetFaucetPage),
  "format-check": withHost(FormatCheckPage),
  "freeze-account": withHost(FreezeAccountPage),
  "holder-snapshot": withHost(HolderSnapshotPage),
  "mint-tokens": withHost(MintTokensPage),
  "multi-sender": withHost(MultiSenderPage),
  "network-status": withHost(NetworkStatusPage),
  "priority-fees": withHost(PriorityFeesPage),
  "revoke-authority": withHost(RevokeAuthorityPage),
  "revoke-delegates": withHost(RevokeDelegatesPage),
  "send-memo": withHost(SendMemoPage),
  "sign-message": withHost(SignMessagePage),
  "sol-convert": withHost(SolConvertPage),
  "solana-pay-qr": withHost(SolanaPayQrPage),
  "stake-accounts": withHost(StakeAccountsPage),
  "stake-sol": withHost(StakeSolPage),
  "token-inspector": withHost(TokenInspectorPage),
  "token-metadata": withHost(TokenMetadataPage),
  "transfer": withHost(TransferPage),
  "tx-inspector": withHost(TxInspectorPage),
  "tx-lookup": withHost(TxLookupPage),
  "upload-arweave": withHost(UploadArweavePage),
  "vanity-address": withHost(VanityAddressPage),
  "wallet-holdings": withHost(WalletHoldingsPage),
  "wrap-sol": withHost(WrapSolPage),
};

export const getToolPage = (
  toolId: string | null | undefined
): ToolPageComponent | null => {
  if (!toolId) return null;
  return TOOL_PAGES[toolId.trim()] ?? null;
};

export type { ToolPageComponent, ToolPageProps } from "./types";
