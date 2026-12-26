export {
  PACKAGED_TOOL_DOCS,
  PACKAGED_TOOL_IDS,
  type PackagedToolDoc,
} from "./catalog.generated";

import { resolveToolId as resolveToolIdImpl } from "./resolveToolId";

/** 从 slug 或 endpoint（/tools/<id>/execute）解析工具 id */
export const resolveToolId = resolveToolIdImpl;

import {
  PACKAGED_TOOL_DOCS,
  PACKAGED_TOOL_IDS,
  type PackagedToolDoc,
} from "./catalog.generated";

/** 列出包内全部工具 id（= packages/<id> 文件夹名） */
export const listPackagedToolIds = (): string[] => [...PACKAGED_TOOL_IDS];

/** 按 id 取工具路径记录；不存在返回 null。说明文案由商店后台提供。 */
export const getPackagedToolDoc = (
  id: string | null | undefined
): PackagedToolDoc | null => {
  if (!id) return null;
  const key = id.trim();
  return PACKAGED_TOOL_DOCS[key] ?? null;
};

/** 包内不再附带技能文档；始终返回 null，商店改读后台 desc / readme */
export const getPackagedToolMarkdown = (
  _id: string | null | undefined
): string | null => null;
