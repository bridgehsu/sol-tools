"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";

/** 与 solskills.com 的 Locale 保持一致 */
export type Locale = "en" | "zh";

export const LOCALES = ["en", "zh"] as const satisfies readonly Locale[];

export const DEFAULT_LOCALE: Locale = "en";

/** 一个模块的中英文词条；en / zh 键必须完全一致 */
export type Dictionary<K extends string> = Record<Locale, Record<K, string>>;

export type TranslateVars = Record<string, string | number>;

export type Translate<K extends string> = (key: K, vars?: TranslateVars) => string;

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export const LocaleProvider = ({ locale, children }: { locale: Locale; children: ReactNode }) => (
  <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
);

export const useLocale = () => useContext(LocaleContext);

export const defineMessages = <K extends string>(dict: Dictionary<K>) => dict;

const format = (template: string, vars?: TranslateVars) =>
  vars
    ? template.replace(/\{(\w+)\}/g, (match, key: string) =>
        key in vars ? String(vars[key]) : match,
      )
    : template;

/** 按当前 Locale 取词条，支持 {name} 占位 */
export const useT = <K extends string>(dict: Dictionary<K>): Translate<K> => {
  const locale = useLocale();
  return useCallback(
    (key, vars) => format(dict[locale]?.[key] ?? dict.en[key] ?? key, vars),
    [dict, locale],
  );
};
