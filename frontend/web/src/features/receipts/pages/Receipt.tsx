import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function Receipt() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Reçus")} endpoint="/api/recus" mode="list" basePath="/recus" />;
}