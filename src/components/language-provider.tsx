"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { languageNames, translate } from "@/lib/i18n";

type LanguageContextValue = { language: string; setLanguage: (language: string) => void; t: (value: string) => string };
const LanguageContext = createContext<LanguageContextValue>({ language: "en", setLanguage: () => undefined, t: (value) => value });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState("en");
  useEffect(() => {
    const savedLanguage = localStorage.getItem("market-language");
    if (savedLanguage && languageNames.some(([code]) => code === savedLanguage)) setLanguageState(savedLanguage);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);
  const setLanguage = (value: string) => {
    setLanguageState(value);
    localStorage.setItem("market-language", value);
  };
  const value = useMemo(() => ({ language, setLanguage, t: (text: string) => translate(language, text) }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return { ...useContext(LanguageContext), languages: languageNames };
}
