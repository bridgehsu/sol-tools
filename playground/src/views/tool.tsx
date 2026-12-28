import { useT } from "../../../src/i18n";
import { getToolPage } from "../../../src/pages/registry";
import { useHeaderInset } from "../hooks/useHeaderInset";
import { messages } from "../i18n/messages";
import { useAppLocale } from "../provider";

/** 单个工具页：只挂载 packages/<toolId> 的页面，与嵌入商店后的内容区一致；标题与返回在顶栏 */
export const ToolView = ({ toolId }: { toolId: string }) => {
  const { locale } = useAppLocale();
  const t = useT(messages);
  const headerInset = useHeaderInset();
  const Page = getToolPage(toolId);

  if (!Page) return <p className="pg__missing">{t("missing", { id: toolId })}</p>;

  return (
    <section className="pg__stage" aria-label={toolId}>
      <Page toolId={toolId} locale={locale} overlayInsetTop={headerInset} />
    </section>
  );
};
