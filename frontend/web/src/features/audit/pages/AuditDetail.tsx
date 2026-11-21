import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function AuditDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail de l'audit")} endpoint="/api/audit" mode="detail" basePath="/audit" />;
}
