import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function EmplacementDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail de l'emplacement")} endpoint="/api/emplacements" mode="detail" basePath="/emplacements" />;
}
