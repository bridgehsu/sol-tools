import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LOCALES, LocaleProvider as ToolLocaleProvider, type Locale } from "../../../src/i18n";

const STORAGE_KEY = "sol-tools:locale";

type LocaleCtx = {
  locale: Locale;
  setLocale: (next: Locale) => void;
};

const Ctx = createContext<LocaleCtx | null>(null);

const readLocale = (): Locale => {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return LOCALES.find((l) => l === saved) ?? "zh";
};

/** 预览语言：持久化到 localStorage，并下发给工具包的 LocaleProvider */
export const LocaleProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLocale] = useState<Locale>(readLocale);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale }), [locale]);

  return (
    <Ctx.Provider value={value}>
      <ToolLocaleProvider locale={locale}>{children}</ToolLocaleProvider>
    </Ctx.Provider>
  );
};

export const useAppLocale = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppLocale outside LocaleProvider");
  return ctx;
};
