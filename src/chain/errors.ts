/** 把任意异常转成可展示的文本；拿不到有效信息时返回空串，由页面回退到通用文案 */
export const errorText = (err: unknown): string => {
  if (err instanceof Error) {
    const message = err.message.trim();
    if (message) return message;
    const named = err.name.trim();
    if (named && named !== "Error") return named;
  }
  return String(err).trim();
};

/** 公共 RPC 通常不开放 getProgramAccounts 等索引查询 */
export const isIndexUnsupported = (err: unknown) =>
  err instanceof Error &&
  /secondary indexes|method unavailable|not supported|disabled|excluded from account secondary/i.test(err.message);
