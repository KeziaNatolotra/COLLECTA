import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function MarcheDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail du marché")} endpoint="/api/marches" mode="detail" basePath="/marches" />;
}
