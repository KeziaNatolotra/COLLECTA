import { useEffect, useState } from "react";
import axios from "axios";
import { LoaderCircle, Printer, QrCode as QrCodeIcon } from "lucide-react";
import { useOutletContext, useParams } from "react-router-dom";
import api from "@/services/api";
import { confirmAction, notify } from "@/services/alerts";
import TaxpayerQrCard from "@/features/contribuables/components/TaxpayerQrCard";
import "./ContribuableQR.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type TaxpayerRecord = {
  id: number;
  nom: string;
  prenom?: string | null;
  contribuable?: {
    id: number;
    reference?: string | null;
    raison_sociale?: string | null;
    contribuable_type?: { nom: string } | null;
  } | null;
};

type GeneratedQrCode = {
  id: number;
  code: string;
  is_active: boolean;
};

function getErrorMessage(
  error: unknown,
  fallback = "Impossible de charger la carte du contribuable.",
): string {
  if (axios.isAxiosError(error)) {
    const validationErrors = error.response?.data?.errors as
      | Record<string, string[]>
      | undefined;
    const firstValidationError = validationErrors
      ? Object.values(validationErrors)[0]?.[0]
      : undefined;

    return firstValidationError ?? error.response?.data?.message ?? fallback;
  }
  return fallback;
}

export default function ContribuableQR() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { user, permissions = [] } = useOutletContext<{
    user: { id: number; nom: string; prenom?: string | null; role: string };
    permissions?: string[];
  }>();
  const [taxpayer, setTaxpayer] = useState<TaxpayerRecord | null>(null);
  const [qrCode, setQrCode] = useState<GeneratedQrCode | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const isContributor = user.role === "contribuables";
  const canGenerate = permissions.includes("qr.generate");
  const taxpayerId = isContributor ? user.id : Number(id);
  const invalidTaxpayerId = !taxpayerId || !Number.isFinite(taxpayerId);

  useEffect(() => {
    if (invalidTaxpayerId) return;
    let active = true;

    const loadCard = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get<{ contribuable: TaxpayerRecord }>(
          `/api/contribuables/${taxpayerId}`,
        );
        if (!active) return;
        setTaxpayer(data.contribuable);

        const profileId = data.contribuable.contribuable?.id;
        if (!profileId) {
          setQrCode(null);
          return;
        }

        const response = await api.get<GeneratedQrCode[]>("/api/qr-codes", {
          params: { contribuable_id: profileId },
        });
        if (active) {
          setQrCode(response.data.find((item) => item.is_active) ?? null);
        }
      } catch (caughtError) {
        if (active) setError(getErrorMessage(caughtError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadCard();

    return () => {
      active = false;
    };
  }, [invalidTaxpayerId, taxpayerId]);

  const generateQrCode = async () => {
    const profileId = taxpayer?.contribuable?.id;
    if (!profileId || !canGenerate) return;

    if (
      qrCode &&
      !(await confirmAction(
        "Renouveler le QR code ?",
        t("Le code actuel sera désactivé et remplacé."),
        "Renouveler",
      ))
    ) {
      return;
    }

    setGenerating(true);
    setError("");
    try {
      const { data } = await api.post<GeneratedQrCode>("/api/qr-codes", {
        contribuable_id: profileId,
      });
      setQrCode(data);
      void notify.success(
        qrCode ? t("QR code renouvelé") : t("QR code généré"),
        t("La carte est prête à être utilisée."),
      );
    } catch (caughtError) {
      const message = getErrorMessage(
        caughtError,
        t("Impossible de générer le QR code du contribuable."),
      );
      setError(message);
      void notify.error(t("Génération impossible"), message);
    } finally {
      setGenerating(false);
    }
  };

  const taxpayerName = taxpayer
    ? taxpayer.contribuable?.raison_sociale
      ?? `${taxpayer.prenom ?? ""} ${taxpayer.nom}`.trim()
    : "";
  const taxpayerType = taxpayer?.contribuable?.contribuable_type?.nom ?? "Contribuable";
  const publicQrUrl = qrCode
    ? `${window.location.origin}/qr-public/${encodeURIComponent(qrCode.code)}`
    : "";

  return (
    <main className="taxpayer-qr-page">
      <header className="taxpayer-qr-header">
        <div>
          <span className="taxpayer-qr-kicker"><QrCodeIcon size={16} />  {t("Carte contribuable")}</span>
          <h1>{t("Carte fiscale avec QR code")}</h1>
          <p>{t("Le QR code ne contient aucune information fiscale lisible par un scan ordinaire.")}</p>
        </div>
        {qrCode && (
          <div className="taxpayer-qr-header-actions">
            {canGenerate && (
              <button
                className="taxpayer-qr-regenerate"
                disabled={generating}
                onClick={() => void generateQrCode()}
                type="button"
              >
                <QrCodeIcon size={16} /> {generating ? t("Régénération…") : "Renouveler le QR"}
              </button>
            )}
          <button className="taxpayer-qr-print" onClick={() => window.print()} type="button">
            <Printer size={17} />  {t("Imprimer la carte")}
          </button>
          </div>
        )}
      </header>

      {invalidTaxpayerId && <p className="taxpayer-qr-error" role="alert">{t("Identifiant du contribuable invalide.")}</p>}
      {error && <p className="taxpayer-qr-error" role="alert">{error}</p>}

      {invalidTaxpayerId ? null : loading ? null : taxpayer && qrCode ? (
        <TaxpayerQrCard
          name={taxpayerName}
          type={taxpayerType}
          reference={taxpayer.contribuable?.reference}
          qrUrl={publicQrUrl}
          showRotationNote={canGenerate}
        />
      ) : taxpayer && canGenerate ? (
        <section className="taxpayer-qr-empty">
          <p>{t("Aucun QR code actif pour ce contribuable.")}</p>
          <button className="taxpayer-qr-print" disabled={generating} onClick={() => void generateQrCode()} type="button">
            {generating ? <LoaderCircle className="taxpayer-qr-spinner" size={17} /> : <QrCodeIcon size={17} />}
            {generating ? t("Génération…") : t("Générer le QR code")}
          </button>
        </section>
      ) : (
        <p className="taxpayer-qr-empty">{t("Le responsable de la commune ou financier doit d’abord générer votre QR code.")}</p>
      )}
    </main>
  );
}
