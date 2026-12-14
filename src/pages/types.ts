import type { ComponentType } from "react";

export type ToolPageProps = {
  /** 工具 id（= tools/<id>） */
  toolId: string;
  /** 商店展示名 */
  title?: string;
  /** 一句话简介 */
  remark?: string;
};

export type ToolPageComponent = ComponentType<ToolPageProps>;
