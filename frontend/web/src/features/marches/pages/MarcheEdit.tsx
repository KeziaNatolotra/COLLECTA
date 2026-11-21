import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function MarcheEdit() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Modification du marché")} endpoint="/api/marches" mode="edit" basePath="/marches" />;
}
