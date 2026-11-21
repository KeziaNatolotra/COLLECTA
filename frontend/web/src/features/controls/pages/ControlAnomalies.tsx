import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ControlAnomalies() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Anomalies des contrôles")} endpoint="/api/controles/anomalies" mode="list" basePath="/controles/anomalies" />;
}
