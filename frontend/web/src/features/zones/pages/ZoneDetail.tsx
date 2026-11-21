import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ZoneDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail de la zone")} endpoint="/api/zones" mode="detail" basePath="/zones" />;
}
