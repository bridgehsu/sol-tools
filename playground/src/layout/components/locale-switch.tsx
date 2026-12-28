import { useT, type Locale } from "../../../../src/i18n";
import { messages } from "../../i18n/messages";
import { useAppLocale } from "../../provider";

const OPTIONS: { id: Locale; label: string }[] = [
  { id: "zh", label: "中" },
  { id: "en", label: "EN" },
];

export const LocaleSwitch = () => {
  const { locale, setLocale } = useAppLocale();
  const t = useT(messages);

  return (
    <div className="pg__seg" role="group" aria-label={t("language")}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={locale === o.id}
          onClick={() => setLocale(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};
