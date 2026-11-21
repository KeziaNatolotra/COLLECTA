import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function TransactionVerify() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Vérifier une transaction")} endpoint={null} mode="detail" basePath="/transactions" />;
}