import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ReceiptVerify() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Vérifier un reçu")} endpoint="/api/recus" mode="list" basePath="/recus" />;
}