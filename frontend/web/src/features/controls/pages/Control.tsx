import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function Control() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Contrôles")} endpoint="/api/controles" mode="list" basePath="/controles" createPermission="controles.register" />;
}
