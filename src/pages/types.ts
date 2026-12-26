import type { ComponentType } from "react";

export type ToolPageProps = {
  /** 工具 id（= packages/<id>） */
  toolId: string;
  /** 商店展示名（可选，本地预览可不传） */
  title?: string;
  /** 一句话简介（可选） */
  remark?: string;
};

export type ToolPageComponent = ComponentType<ToolPageProps>;
