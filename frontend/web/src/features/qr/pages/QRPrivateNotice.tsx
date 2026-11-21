import { ShieldCheck } from "lucide-react";
import "./QRPrivateNotice.css";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function QRPrivateNotice() {
  const { t } = useLanguage();
  return (
    <main className="qr-private-notice">
      <ShieldCheck size={42} aria-hidden="true" />
      <h1>{t("Informations protégées")}</h1>
      <p>
        
        {t("Ce QR code ne révèle aucune information lors d’un scan ordinaire. Utilisez l’application COLLECTA autorisée pour consulter la situation fiscale.")}
      </p>
    </main>
  );
}
