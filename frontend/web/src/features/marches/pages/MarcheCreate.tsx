import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function MarcheCreate() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Marché")} endpoint="/api/marches" mode="create" basePath="/marches" />;
}
