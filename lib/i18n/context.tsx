"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { en } from "@/locales/en";
import { ar } from "@/locales/ar";
import type { Translations } from "@/locales/en";

export type Locale = "en" | "ar";

const STORAGE_KEY = "limenilla:locale";

const dictionaries: Record<Locale, Translations> = { en, ar };

function resolveKey(
  obj: Record<string, unknown>,
  path: string
): string {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (typeof current !== "object" || current === null) return path;
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : path;
}

function buildT(locale: Locale) {
  return function t(key: string, vars?: Record<string, string>): string {
    let value = resolveKey(
      dictionaries[locale] as unknown as Record<string, unknown>,
      key
    );
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        value = value.replace(`{{${k}}}`, v);
      }
    }
    return value;
  };
}

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string>) => string;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  setLocale: () => {},
  t: buildT("en"),
  isRTL: false,
});

function applyLocaleToDOM(locale: Locale) {
  const dir = locale === "ar" ? "rtl" : "ltr";
  document.documentElement.setAttribute("dir", dir);
  document.documentElement.setAttribute("lang", locale);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved === "ar" || saved === "en") {
        setLocaleState(saved);
        applyLocaleToDOM(saved);
      }
    } catch {
      /* localStorage unavailable */
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    applyLocaleToDOM(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* localStorage unavailable */
    }
  }, []);

  const t = useCallback(buildT(locale), [locale]);

  return (
    <LanguageContext.Provider
      value={{ locale, setLocale, t, isRTL: locale === "ar" }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
