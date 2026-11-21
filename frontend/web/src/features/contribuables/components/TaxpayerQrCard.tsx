import { ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useLanguage } from "@/i18n/LanguageProvider";

interface TaxpayerQrCardProps {
  name: string;
  type: string;
  reference?: string | null;
  qrUrl: string;
  showRotationNote?: boolean;
}

export default function TaxpayerQrCard({
  name,
  type,
  reference,
  qrUrl,
  showRotationNote = false,
}: TaxpayerQrCardProps) {
  const { t } = useLanguage();

  return (
    <div className="taxpayer-card">
      <article
        className="taxpayer-card-face taxpayer-card-single"
        aria-label={t("Carte contribuable")}
      >
        <div className="taxpayer-card-front-details">
          <div className="taxpayer-card-brand-row">
            <span className="taxpayer-card-brand">{t("COLLECTA · COMMUNE")}</span>
          </div>
          <h2>{name}</h2>
          <p className="taxpayer-card-type">{type}</p>
          <p className="taxpayer-card-reference">
            {reference ?? t("Référence non renseignée")}
          </p>
          <span className="taxpayer-card-confidential">
            <ShieldCheck size={15} aria-hidden="true" />
            {t("Informations protégées")}
          </span>
        </div>
        <div className="taxpayer-card-qr-panel">
          <span className="taxpayer-card-qr-title">{t("Carte contribuable")}</span>
          <div className="taxpayer-card-qr">
            <QRCodeSVG value={qrUrl} size={176} level="M" includeMargin />
          </div>
          <small>{t("À scanner dans l’application")}</small>
        </div>
      </article>

      {showRotationNote && (
        <p className="taxpayer-card-rotation-note">
          {t("Le renouvellement désactive le QR précédent.")}
        </p>
      )}
    </div>
  );
}
