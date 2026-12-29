/** 触发浏览器下载一段文本（CSV、JSON 等） */
export const downloadText = (text: string, filename: string, type = "text/plain") => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
