import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { translate, type AppLanguage } from "./messages";

export function localeForLanguage(language: AppLanguage): string {
  return language === "mg" ? "mg-MG" : "fr-FR";
}

const STORAGE_KEY = "collecta-language";

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: (message: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function storedLanguage(): AppLanguage {
  try {
    return localStorage.getItem(STORAGE_KEY) === "fr" ? "fr" : "mg";
  } catch {
    return "mg";
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>(storedLanguage);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
    document.documentElement.setAttribute("lang", language);
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (message: string) => translate(message, language),
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage doit être utilisé dans un LanguageProvider");
  }

  return context;
}
