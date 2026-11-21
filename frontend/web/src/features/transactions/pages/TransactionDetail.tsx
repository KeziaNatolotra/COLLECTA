import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function TransactionDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail de la transaction")} endpoint={null} mode="detail" basePath="/transactions" />;
}