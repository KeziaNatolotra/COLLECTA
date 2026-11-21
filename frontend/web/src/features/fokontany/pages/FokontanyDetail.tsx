import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function FokontanyDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail du fokontany")} endpoint="/api/fokontany" mode="detail" basePath="/fokontany" />;
}
