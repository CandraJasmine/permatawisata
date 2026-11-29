import React, { createContext, useContext, useEffect, useState } from "react";
import { translations } from "./translations";

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem("app_lang");
      return saved === "en" ? "en" : "id";
    } catch {
      return "id";
    }
  });

  const changeLanguage = (lang) => {
    const nextLang = lang === "en" ? "en" : "id";
    setLanguageState(nextLang);
    try {
      localStorage.setItem("app_lang", nextLang);
    } catch (e) {
      console.warn("Gagal menyimpan app_lang ke localStorage:", e);
    }
  };

  // Fungsi toggle untuk beralih antara 'id' dan 'en', atau set ke target jika diberikan
  const toggleLang = (targetLang) => {
    if (targetLang === "id" || targetLang === "en") {
      changeLanguage(targetLang);
      return;
    }
    const nextLang = language === "id" ? "en" : "id";
    changeLanguage(nextLang);
  };

  // Sinkronisasi otomatis antar-tab browser jika ada perubahan bahasa
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === "app_lang" && (event.newValue === "id" || event.newValue === "en")) {
        setLanguageState(event.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const t = (key) => {
    return translations[language]?.[key] || translations["id"]?.[key] || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        lang: language,
        isEn: language === "en",
        setLanguage: changeLanguage,
        setLang: changeLanguage,
        changeLanguage,
        toggleLang,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
export const useLang = useLanguage;