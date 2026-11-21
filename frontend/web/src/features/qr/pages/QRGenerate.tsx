import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import {
  LoaderCircle,
  Printer,
  QrCode as QrCodeIcon,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useOutletContext } from "react-router-dom";
import api from "@/services/api";
import { confirmAction, notify } from "@/services/alerts";
import "./QRGenerate.css";
import "@/features/contribuables/pages/ContribuableQR.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Taxpayer {
  nom: string;
  prenom?: string | null;
  contribuable?: {
    id: number;
    reference?: string | null;
    raison_sociale?: string | null;
    contribuable_type?: { nom: string } | null;
  } | null;
}

interface GeneratedQrCode {
  id: number;
  code: string;
  is_active: boolean;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;

  const validationErrors = error.response?.data?.errors as
    | Record<string, string[]>
    | undefined;
  const firstValidationError = validationErrors
    ? Object.values(validationErrors)[0]?.[0]
    : undefined;

  return (
    firstValidationError ??
    error.response?.data?.message ??
    fallback
  );
}

export default function QRGenerate() {
  const { t } = useLanguage();
  const { permissions = [] } = useOutletContext<{ permissions?: string[] }>();
  const canGenerate = permissions.includes("qr.generate");
  const [taxpayers, setTaxpayers] = useState<Taxpayer[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [qrCode, setQrCode] = useState<GeneratedQrCode | null>(null);
  const [loadingTaxpayers, setLoadingTaxpayers] = useState(true);
  const [loadingQrCode, setLoadingQrCode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canGenerate) return;

    let active = true;

    const loadTaxpayers = async () => {
      try {
        const { data } = await api.get<{ contribuables: Taxpayer[] }>(
          "/api/contribuables",
        );
        if (!Array.isArray(data.contribuables)) {
          throw new Error(t("Réponse invalide lors du chargement des contribuables."));
        }
        if (active) setTaxpayers(data.contribuables);
      } catch (caughtError) {
        if (active) {
          setError(
            getErrorMessage(
              caughtError,
              t("Impossible de charger la liste des contribuables."),
            ),
          );
        }
      } finally {
        if (active) setLoadingTaxpayers(false);
      }
    };

    void loadTaxpayers();

    return () => {
      active = false;
    };
  }, [canGenerate]);

  useEffect(() => {
    if (!canGenerate || !selectedProfileId) return;

    let active = true;

    const loadActiveQrCode = async () => {
      try {
        const { data } = await api.get<GeneratedQrCode[]>("/api/qr-codes", {
          params: { contribuable_id: selectedProfileId },
        });
        if (!Array.isArray(data)) {
          throw new Error(t("Réponse invalide lors du chargement du QR code."));
        }
        if (active) {
          setQrCode(data.find((item) => item.is_active) ?? null);
        }
      } catch (caughtError) {
        if (active) {
          setError(
            getErrorMessage(
              caughtError,
              t("Impossible de vérifier le QR code existant."),
            ),
          );
        }
      } finally {
        if (active) setLoadingQrCode(false);
      }
    };

    void loadActiveQrCode();

    return () => {
      active = false;
    };
  }, [canGenerate, selectedProfileId]);

  const selectedTaxpayer = taxpayers.find(
    (taxpayer) => String(taxpayer.contribuable?.id) === selectedProfileId,
  );
  const taxpayerName = selectedTaxpayer
    ? selectedTaxpayer.contribuable?.raison_sociale ??
      `${selectedTaxpayer.prenom ?? ""} ${selectedTaxpayer.nom}`.trim()
    : "";
  const taxpayerType =
    selectedTaxpayer?.contribuable?.contribuable_type?.nom ?? "Contribuable";
  const publicQrUrl = qrCode
    ? `${window.location.origin}/qr-public/${encodeURIComponent(qrCode.code)}`
    : "";

  const generateQrCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedProfileId || !canGenerate) return;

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
        contribuable_id: Number(selectedProfileId),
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
      notify.error(t("Génération impossible"), message);
    } finally {
      setGenerating(false);
    }
  };

  if (!canGenerate) {
    return (
      <main className="taxpayer-qr-page">
        <p className="taxpayer-qr-error" role="alert">
          
          {t("Vous n’avez pas la permission de générer un QR code.")}
        </p>
      </main>
    );
  }

  return (
    <main className="taxpayer-qr-page qr-generate-page">
      <header className="taxpayer-qr-header">
        <div>
          <span className="taxpayer-qr-kicker">
            <QrCodeIcon size={16} />  {t("Gestion des QR codes")}
          </span>
          <h1>{t("Générer un QR code")}</h1>
          <p>
            
            {t("Sélectionnez un contribuable pour créer ou renouveler sa carte QR.")}
          </p>
        </div>
      </header>

      {error && (
        <p className="taxpayer-qr-error" role="alert">
          {error}
        </p>
      )}
      <form className="qr-generation-panel" onSubmit={generateQrCode}>
        <label htmlFor="qr-taxpayer">{t("Contribuable")}</label>
        <select
          id="qr-taxpayer"
          onChange={(event) => {
            const profileId = event.target.value;
            setSelectedProfileId(profileId);
            setQrCode(null);
            setLoadingQrCode(Boolean(profileId));
            setError("");
          }}
          value={selectedProfileId}
          disabled={loadingTaxpayers || generating}
          required
        >
          <option value="">
            
            {t("Sélectionner un contribuable")}
          </option>
          {taxpayers.map((taxpayer) => {
            const profile = taxpayer.contribuable;
            if (!profile) return null;

              const name =
                profile.raison_sociale ??
                `${taxpayer.prenom ?? ""} ${taxpayer.nom}`.trim();
              return (
                <option key={profile.id} value={profile.id}>
                  {name} · {profile.reference ?? t("Sans référence")}
                </option>
              );
          })}
        </select>
        <p>
          
          {t("Le QR contient uniquement un lien opaque. Les informations fiscales restent accessibles uniquement depuis l’application autorisée.")}
        </p>
        <button
          className="taxpayer-qr-print"
          type="submit"
          disabled={!selectedProfileId || loadingQrCode || generating}
        >
          {generating || loadingQrCode ? (
            <LoaderCircle className="taxpayer-qr-spinner" size={17} />
          ) : (
            <QrCodeIcon size={17} />
          )}
          {generating
            ? t("Génération…")
            : qrCode
              ? t("Renouveler le QR code")
              : t("Générer le QR code")}
        </button>
      </form>

      {!taxpayers.some((taxpayer) => taxpayer.contribuable) &&
        !loadingTaxpayers &&
        !error && (
        <p className="taxpayer-qr-empty">
          
          {t("Aucun contribuable disponible pour générer un QR code.")}
        </p>
      )}

      {loadingQrCode && selectedProfileId ? (
        <div className="taxpayer-qr-loading">
          <LoaderCircle className="taxpayer-qr-spinner" size={22} />
          
          {t("Vérification du QR code existant…")}
        </div>
      ) : selectedTaxpayer && qrCode ? (
        <article className="taxpayer-card">
          <div className="taxpayer-card-details">
            <span className="taxpayer-card-brand">{t("COLLECTA · COMMUNE")}</span>
            <h2>{taxpayerName}</h2>
            <p className="taxpayer-card-type">{taxpayerType}</p>
            <p className="taxpayer-card-reference">
              {selectedTaxpayer.contribuable?.reference ??
                t("Référence non renseignée")}
            </p>
            <span className="taxpayer-card-confidential">
              <ShieldCheck size={15} />  {t("Informations protégées")}
            </span>
          </div>
          <div className="taxpayer-card-qr">
            <QRCodeSVG value={publicQrUrl} size={176} level="M" includeMargin />
            <small>{t("À scanner dans l’application")}</small>
          </div>
          <button
            className="taxpayer-qr-print qr-generate-print"
            onClick={() => window.print()}
            type="button"
          >
            <Printer size={17} />  {t("Imprimer la carte")}
          </button>
        </article>
      ) : selectedTaxpayer && !error ? (
        <p className="taxpayer-qr-empty">
          
          {t("Aucun QR actif pour ce contribuable. Utilisez le bouton ci-dessus pour le générer.")}
        </p>
      ) : null}
    </main>
  );
}
