import { listPackagedToolIds } from "../../../src/index";
import { useT } from "../../../src/i18n";
import { RouteLink } from "../components/route-link";
import { getToolMeta } from "../config/tools";
import { messages } from "../i18n/messages";
import { useAppLocale } from "../provider";

/** 首页：列出 packages 下所有工具 */
export const HomeView = () => {
  const { locale } = useAppLocale();
  const t = useT(messages);

  return (
    <>
      <div className="pg__hero">
        <h1>{t("homeTitle")}</h1>
        <p>{t("homeDesc")}</p>
      </div>
      <div className="pg__list">
        {listPackagedToolIds().map((id) => {
          const meta = getToolMeta(id, locale);
          return (
            <RouteLink key={id} to={id} className="pg__item">
              <span className="pg__item-main">
                <strong>{meta?.name ?? id}</strong>
                <em>{meta?.hint ?? id}</em>
              </span>
              <span className="pg__item-path">packages/{id}</span>
            </RouteLink>
          );
        })}
      </div>
    </>
  );
};
