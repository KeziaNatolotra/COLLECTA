import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ControlReport() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Rapport des contrôles")} endpoint="/api/reports/controls" mode="list" basePath="/rapports/controles" collectionKey="data" exportUrl="/api/reports/controls/export" />;
}
