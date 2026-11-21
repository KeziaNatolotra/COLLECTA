import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function Marche() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Marchés")} endpoint="/api/marches" mode="list" basePath="/marches" />;
}
