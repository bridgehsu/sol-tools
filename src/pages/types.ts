import type { ComponentType } from "react";
import type { Locale } from "../i18n";

export type ToolPageProps = {
  /** 工具 id（= packages/<id>） */
  toolId: string;
  /** 商店展示名（可选，本地预览可不传） */
  title?: string;
  /** 一句话简介（可选） */
  remark?: string;
  /** 宿主的连接钱包入口，WalletActionButton 提示里的「连接钱包」会调用它；不传时用内置逻辑（优先 Phantom） */
  onConnectWallet?: () => void;
  /** 界面语言；不传时沿用外层 LocaleProvider，默认 en */
  locale?: Locale;
  /** 宿主吸顶头部高度（px），提示气泡等浮层不会被它遮挡；默认 8 */
  overlayInsetTop?: number;
};

export type ToolPageComponent = ComponentType<ToolPageProps>;
