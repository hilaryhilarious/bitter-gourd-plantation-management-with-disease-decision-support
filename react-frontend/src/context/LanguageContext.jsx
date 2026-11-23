import { createContext, useContext, useEffect, useState } from "react";

const key = "gourdian.analysisLanguage";
const LanguageContext = createContext(null);

function initialLanguage() {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "en" || saved === "fil") return saved;
  } catch {
    // A browser can disable persistent storage.
  }
  return /^(fil|tl)(-|$)/i.test(navigator.language) ? "fil" : "en";
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(initialLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function choose(value) {
    setLanguage(value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // Keep the current choice for this visit.
    }
  }

  return <LanguageContext.Provider value={{ language, choose }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const { language, choose } = useContext(LanguageContext);
  return { language, choose, t: (en, fil) => language === "fil" ? fil : en };
}

export function LanguageSelect() {
  const { language, choose, t } = useLanguage();
  return (
    <label className="field gd-language-field">
      <span>{t("Language", "Wika")}</span>
      <select value={language} onChange={event => choose(event.target.value)}>
        <option value="en" lang="en">English</option>
        <option value="fil" lang="fil">Tagalog</option>
      </select>
    </label>
  );
}
