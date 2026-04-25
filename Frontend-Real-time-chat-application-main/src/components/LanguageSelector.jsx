import { useState, useEffect } from "react";
import { LANGUAGES } from "../constants";
import useAuthUser from "../hooks/useAuthUser";

const LanguageSelector = () => {
  const { authUser } = useAuthUser();

  const [selectedLang, setSelectedLang] = useState(() => {
    return localStorage.getItem("translationLanguage") || "";
  });

  // Sync once authUser loads (in case localStorage had nothing)
  useEffect(() => {
    const stored = localStorage.getItem("translationLanguage");
    if (!stored && authUser?.nativeLanguage) {
      setSelectedLang(authUser.nativeLanguage.toLowerCase());
    }
  }, [authUser]);

  // Listen for language changes from other components / tabs
  useEffect(() => {
    const onLangChange = () => {
      setSelectedLang(localStorage.getItem("translationLanguage") || "");
    };
    window.addEventListener("translationLanguageChanged", onLangChange);
    window.addEventListener("storage", onLangChange);
    return () => {
      window.removeEventListener("translationLanguageChanged", onLangChange);
      window.removeEventListener("storage", onLangChange);
    };
  }, []);

  const handleChange = (e) => {
    const lang = e.target.value;
    setSelectedLang(lang);
    localStorage.setItem("translationLanguage", lang);
    // Dispatch custom event so same-tab components react immediately
    window.dispatchEvent(new Event("translationLanguageChanged"));
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs opacity-60">🌐 Translate to:</span>
      <select
        value={selectedLang}
        onChange={handleChange}
        className="select select-xs select-bordered"
      >
        <option value="">Off</option>
        {LANGUAGES.map((lang) => (
          <option key={lang} value={lang.toLowerCase()}>
            {lang}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;
