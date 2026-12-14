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

/** 列出包内全部工具 id（= tools/<id> 文件夹名） */
export const listPackagedToolIds = (): string[] => [...PACKAGED_TOOL_IDS];

/** 按 id 取文档；不存在返回 null */
export const getPackagedToolDoc = (
  id: string | null | undefined
): PackagedToolDoc | null => {
  if (!id) return null;
  const key = id.trim();
  return PACKAGED_TOOL_DOCS[key] ?? null;
};

/** 详情页用 Markdown（优先正文） */
export const getPackagedToolMarkdown = (
  id: string | null | undefined
): string | null => {
  const doc = getPackagedToolDoc(id);
  return doc?.markdown || doc?.raw || null;
};
