/** 从 slug 或 endpoint（/tools/<id>/execute）解析工具 id */
export const resolveToolId = (
  slugOrEndpoint: string | null | undefined
): string | null => {
  if (!slugOrEndpoint) return null;
  const raw = slugOrEndpoint.trim();
  if (!raw) return null;
  const fromEndpoint = raw
    .replace(/^\/+|\/+$/g, "")
    .replace(/^tools\//, "")
    .replace(/\/execute$/i, "")
    .replace(/\/.*$/, "");
  const id = fromEndpoint || raw;
  return id.trim() || null;
};
