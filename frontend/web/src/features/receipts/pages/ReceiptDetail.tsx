import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ReceiptDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail du reçu")} endpoint="/api/recus" mode="detail" basePath="/recus" />;
}