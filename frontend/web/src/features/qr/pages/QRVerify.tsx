import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function QRVerify() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Vérifier un code QR")} endpoint="/api/qr-codes" mode="list" basePath="/qr" />;
}