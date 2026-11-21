import { Languages } from "lucide-react";

import { useLanguage } from "./LanguageProvider";

export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className="language-switcher">
      <Languages size={16} aria-hidden="true" />
      <span className="sr-only">{t("Choisir la langue")}</span>
      <select
        aria-label={t("Choisir la langue")}
        value={language}
        onChange={(event) => setLanguage(event.target.value === "fr" ? "fr" : "mg")}
      >
        <option value="mg">{t("Malgache")}</option>
        <option value="fr">{t("Français")}</option>
      </select>
    </label>
  );
}
