import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ControlDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail du contrôle")} endpoint="/api/controles" mode="detail" basePath="/controles" />;
}
