import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/ui/Loading";
import api from "@/services/api";
import type { Taxe } from "@/types/Taxe";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface TaxeDetailRecord extends Taxe {
  created_at?: string | null;
}

function formatAmount(value: number | string | null, locale: string): string {
  if (value == null || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${new Intl.NumberFormat(locale).format(amount)} Ar`
    : `${value} Ar`;
}

const frequencyLabels: Record<string, string> = {
  journaliere: "Journalière",
  hebdomadaire: "Hebdomadaire",
  mensuelle: "Mensuelle",
  trimestrielle: "Trimestrielle",
  semestrielle: "Semestrielle",
  annuelle: "Annuelle",
  ponctuelle: "Ponctuelle",
  personnalisee: "Personnalisée",
};

const calculationLabels: Record<string, string> = {
  surface: "Surface",
  quantite: "Quantité",
  nombre_unites: "Nombre d’unités",
  jour_stand: "Nombre de jours",
  nombre_jours: "Nombre de jours",
  nombre_nuitees: "Nombre de nuitées",
  pourcentage: "Pourcentage",
  tranche: "Par tranche",
  base_imposable: "Base imposable",
};

export default function TaxeDetail() {
  const { t, language } = useLanguage();
  const formatLocalizedAmount = (value: number | string | null) =>
    formatAmount(value, localeForLanguage(language));
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { permissions = [] } = useOutletContext<{ permissions?: string[] }>();
  const [result, setResult] = useState<{
    id: string;
    taxe: TaxeDetailRecord | null;
    error: string;
  } | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;

    let active = true;

    api
      .get<TaxeDetailRecord>(`/api/taxes/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (active) setResult({ id, taxe: data, error: "" });
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        const error = axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? "Impossible de charger le détail de la taxe."
          : "Impossible de charger le détail de la taxe.";
        setResult({ id, taxe: null, error });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const closeModal = () => navigate("/taxes");
  const matchingResult = id && result?.id === id ? result : null;
  const loading = Boolean(id && !matchingResult);
  const error = !id
    ? "Identifiant de la taxe manquant."
    : matchingResult?.error ?? "";
  const taxe = matchingResult?.taxe ?? null;

  const removeTaxe = async () => {
    if (!taxe || !window.confirm(`Supprimer « ${taxe.libelle} » ?`)) return;

    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/api/taxes/${taxe.id}`);
      navigate("/taxes");
    } catch (caughtError: unknown) {
      setDeleteError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.errors?.taxe?.[0] ??
              caughtError.response?.data?.message ??
              "Impossible de supprimer cette taxe."
          : "Impossible de supprimer cette taxe.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const frequency = taxe?.periodicite?.frequence;
  const frequencyLabel = frequency
    ? frequencyLabels[frequency]
      ? t(frequencyLabels[frequency])
      : taxe?.periodicite?.libelle ?? frequency
    : taxe?.periodicite?.libelle ?? "—";
  const calculationParameters = taxe?.parametres_calcul
    ?? (taxe?.base_calcul ? [taxe.base_calcul] : []);
  const isBracketRule = calculationParameters.includes("tranche");

  return (
    <Modal
      open
      title={taxe ? `Détail : ${taxe.libelle}` : t("Détail de la taxe")}
      className="user-modal-panel taxe-modal-panel taxe-detail-route-modal"
      onClose={closeModal}
    >
      <div className="taxe-modal-content">
        {loading ? (
          <Loading label={t("Chargement du détail de la taxe...")} />
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : taxe ? (
          <>
            <p className="taxe-detail-description">
              
              {t("La taxe définit une règle générale. Elle ne crée pas de dette tant qu’une obligation n’est pas générée.")}
            </p>
            {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
            <dl className="taxe-detail-grid">
              <div><dt>{t("Code")}</dt><dd>{taxe.code}</dd></div>
              <div><dt>{t("Libellé")}</dt><dd>{taxe.libelle}</dd></div>
              <div><dt>{t("Nature")}</dt><dd>{taxe.nature === "redevance" ? t("Redevance") : t("Taxe")}</dd></div>
              <div><dt>{t("Description")}</dt><dd>{taxe.description || "—"}</dd></div>
              <div>
                <dt>{t("Règle de calcul")}</dt>
                <dd>
                  {taxe.type_montant === "fixe"
                    ? t("Montant fixe")
                    : isBracketRule
                      ? `${t("Par tranche selon")} ${calculationLabels[taxe.base_calcul ?? ""] ? t(calculationLabels[taxe.base_calcul ?? ""]) : taxe.base_calcul}`
                      : calculationParameters.map((parameter) => calculationLabels[parameter] ? t(calculationLabels[parameter]) : parameter).join(" × ") || "—"}
                </dd>
              </div>
              <div>
                <dt>{t("Montant ou tarif")}</dt>
                <dd>
                  {taxe.type_montant === "fixe"
                    ? formatLocalizedAmount(taxe.montant ?? taxe.montant_fixe)
                    : calculationParameters.includes("pourcentage")
                      ? `${taxe.tarif_unitaire ?? "—"} %`
                      : isBracketRule
                        ? t("Montant déterminé par la tranche")
                        : `${formatLocalizedAmount(taxe.tarif_unitaire)} par unité de calcul`}
                </dd>
              </div>
              {isBracketRule && taxe.tranches && (
                <div className="taxe-detail-brackets">
                  <dt>{t("Montants par tranche")}</dt>
                  <dd>
                    <ul>
                      {taxe.tranches.map((tranche, index) => (
                        <li key={`${tranche.minimum}-${index}`}>
                          [{tranche.minimum}; {tranche.maximum ?? "∞"}[ : {formatLocalizedAmount(tranche.montant)}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              <div><dt>{t("Périodicité")}</dt><dd>{frequencyLabel}</dd></div>
              {frequency === "personnalisee" && (
                <div><dt>{t("Intervalle")}</dt><dd>{taxe.n ?? "—"} {t("jours")}</dd></div>
              )}
              <div><dt>{t("Délai de tolérance")}</dt><dd>{taxe.delai ?? taxe.delai_paiement_jours ?? 0} {t("jours")}</dd></div>
              <div><dt>{t("Paiement fractionné")}</dt><dd>{taxe.partiel ? t("Autorisé") : t("Non autorisé")}</dd></div>
              <div><dt>{t("Statut")}</dt><dd>{t(taxe.is_active ? "Actif" : "Inactif")}</dd></div>
            </dl>
            <footer className="taxe-modal-actions">
              <Link className="btn-secondary" to={`/taxes/${taxe.id}/history`}>
                
                {t("Consulter l’historique")}
              </Link>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => navigate(`/taxes/${taxe.id}/edit`)}
              >
                
                {t("Modifier")}
              </button>
              {permissions.includes("taxes.delete") && (
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => void removeTaxe()}
                  disabled={deleting}
                >
                  {deleting ? t("Suppression...") : t("Supprimer")}
                </button>
              )}
            </footer>
          </>
        ) : (
          <p>{t("Aucun détail disponible pour cette taxe.")}</p>
        )}
      </div>
    </Modal>
  );
}
