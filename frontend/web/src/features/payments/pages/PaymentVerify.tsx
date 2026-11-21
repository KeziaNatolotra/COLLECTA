import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function PaymentVerify() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Vérifier un paiement")} endpoint="/api/paiements" mode="list" basePath="/paiements" />;
}