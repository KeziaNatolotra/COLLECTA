import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function PaymentDetail() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Détail du paiement")} endpoint="/api/paiements" mode="detail" basePath="/paiements" />;
}