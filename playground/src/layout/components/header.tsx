import { ArrowLeft } from "lucide-react";
import { useT } from "../../../../src/i18n";
import { RouteLink } from "../../components/route-link";
import { getToolMeta } from "../../config/tools";
import { messages } from "../../i18n/messages";
import { useAppLocale, useToolRoute } from "../../provider";
import { LocaleSwitch } from "./locale-switch";
import { NetworkSwitch } from "./network-switch";
import { WalletButton } from "./wallet-button";

export const Header = () => {
  const { toolId, go } = useToolRoute();
  const { locale } = useAppLocale();
  const t = useT(messages);

  return (
    <header className="pg__top">
      <div className="pg__top-inner">
        <RouteLink to="" className="pg__brand">
          <span className="pg__mark" aria-hidden="true">
            S
          </span>
          <span className="pg__brand-text">
            <strong>sol-tools</strong>
            <em>Playground</em>
          </span>
        </RouteLink>

        {toolId ? (
          <nav className="pg__crumb" aria-label={t("crumb")}>
            <button type="button" className="pg__back" onClick={() => go("")}>
              <ArrowLeft aria-hidden="true" />
              {t("back")}
            </button>
            <strong>{getToolMeta(toolId, locale)?.name ?? toolId}</strong>
            <code>{toolId}</code>
          </nav>
        ) : (
          <p className="pg__top-note">{t("topNote")}</p>
        )}

        <div className="pg__controls">
          <LocaleSwitch />
          <NetworkSwitch />
          <WalletButton />
        </div>
      </div>
    </header>
  );
};
