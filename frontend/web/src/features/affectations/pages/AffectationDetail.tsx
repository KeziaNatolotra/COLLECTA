import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/ui/Loading";
import api from "@/services/api";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface AffectationDetailRecord {
  id: number;
  taxe: {
    id: number;
    libelle: string;
    code?: string | null;
    periodicite?: { id: number; libelle: string; frequence: string } | null;
    delai?: number | null;
    delai_paiement_jours?: number | null;
  } | null;
  periodicite: { id: number; libelle: string; frequence: string } | null;
  contribuable: {
    id: number;
    nom: string;
    prenom: string | null;
    contribuable?: { reference?: string | null; emplacement?: string | null } | null;
  } | null;
  date_debut: string | null;
  date_fin: string | null;
  nombre_jours: number | null;
  nombre_nuitees: number | null;
  quantite: number | string | null;
  surface: number | string | null;
  nombre_unites: number | null;
  prix_reference: number | string | null;
  observations: string | null;
  is_active: boolean;
  categorie_contribuable: string | null;
  contribuable_type: { id: number; nom: string } | null;
  zone: string | null;
  zone_reference: { id: number; nom: string } | null;
  marche: string | null;
  marche_reference: { id: number; nom: string } | null;
  secteur: string | null;
  fokontany_reference: { id: number; nom: string } | null;
  delai_paiement_jours: number;
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

function formatValue(value: string | number | null | undefined): string {
  return value == null || value === "" ? "—" : String(value);
}

export default function AffectationDetail() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { permissions = [] } = useOutletContext<{ permissions?: string[] }>();
  const [result, setResult] = useState<{ id: string; affectation: AffectationDetailRecord | null; error: string } | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;

    let active = true;

    api
      .get<AffectationDetailRecord>(`/api/affectations/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (active) setResult({ id, affectation: data, error: "" });
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        const error = axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? "Impossible de charger le détail de l’affectation."
          : "Impossible de charger le détail de l’affectation.";
        setResult({ id, affectation: null, error });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const closeModal = () => navigate("/affectations");
  const matchingResult = id && result?.id === id ? result : null;
  const loading = Boolean(id && !matchingResult);
  const error = !id ? "Identifiant de l’affectation manquant." : matchingResult?.error ?? "";
  const affectation = matchingResult?.affectation ?? null;
  const removeAffectation = async () => {
    if (!affectation || !window.confirm("Retirer cette affectation ?")) return;

    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/api/affectations/${affectation.id}`);
      navigate("/affectations");
    } catch (caughtError: unknown) {
      setDeleteError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? "Impossible de retirer cette affectation."
          : "Impossible de retirer cette affectation.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const contribuableLabel = affectation?.contribuable
    ? [affectation.contribuable.prenom, affectation.contribuable.nom].filter(Boolean).join(" ") ||
        affectation.contribuable.contribuable?.reference || "—"
    : "—";

  return (
    <Modal
      open
      title={affectation ? `Détail : ${affectation.taxe?.libelle ?? "Affectation"}` : t("Détail de l’affectation")}
      className="user-modal-panel affectation-modal-panel"
      onClose={closeModal}
    >
      <div className="affectation-modal-content">
        {loading ? (
          <Loading label={t("Chargement du détail de l’affectation...")} />
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : affectation ? (
          <>
            <p className="affectation-modal-description">
              
              {t("Informations détaillées sur cette affectation et les contribuables concernés.")}
            </p>
            {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
            <dl className="affectation-detail-grid">
              <div><dt>{t("Taxe")}</dt><dd>{affectation.taxe?.libelle ?? "—"}</dd></div>
              <div><dt>{t("Code")}</dt><dd>{affectation.taxe?.code ?? "—"}</dd></div>
              <div><dt>{t("Contribuables concernés")}</dt><dd>{contribuableLabel === "—" ? "Selon les filtres" : contribuableLabel}</dd></div>
              <div><dt>{t("Référence")}</dt><dd>{affectation.contribuable?.contribuable?.reference ?? "—"}</dd></div>
              <div><dt>{t("Périodicité")}</dt><dd>{affectation.taxe?.periodicite?.libelle ?? affectation.periodicite?.libelle ?? "—"}</dd></div>
              <div><dt>{t("Date de début")}</dt><dd>{formatDate(affectation.date_debut, locale)}</dd></div>
              <div><dt>{t("Date de fin")}</dt><dd>{formatDate(affectation.date_fin, locale)}</dd></div>
              <div><dt>{t("Délai de tolérance")}</dt><dd>{affectation.taxe?.delai ?? affectation.taxe?.delai_paiement_jours ?? affectation.delai_paiement_jours} {t("jours")}</dd></div>
              <div><dt>{t("Nombre de jours")}</dt><dd>{formatValue(affectation.nombre_jours)}</dd></div>
              <div><dt>{t("Nombre de nuitées")}</dt><dd>{formatValue(affectation.nombre_nuitees)}</dd></div>
              <div><dt>{t("Quantité")}</dt><dd>{formatValue(affectation.quantite)}</dd></div>
              <div><dt>{t("Surface (m²)")}</dt><dd>{formatValue(affectation.surface)}</dd></div>
              <div><dt>{t("Nombre d’unités")}</dt><dd>{formatValue(affectation.nombre_unites)}</dd></div>
              {affectation.prix_reference != null && (
                <div><dt>{t("Base imposable")}</dt><dd>{formatValue(affectation.prix_reference)} Ar</dd></div>
              )}
              <div><dt>{t("Statut")}</dt><dd>{affectation.is_active ? "Active" : "Inactive"}</dd></div>
            </dl>
            <footer className="affectation-modal-actions">
              <Link className="btn-secondary" to={`/affectations`}>{t("Fermer")}</Link>
              {permissions.includes("affectations.deactivate") && (
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => void removeAffectation()}
                  disabled={deleting}
                >
                  {deleting ? "Retrait..." : "Retirer l’affectation"}
                </button>
              )}
              <button className="btn-primary" type="button" onClick={() => navigate(`/affectations`)}>
                OK
              </button>
            </footer>
          </>
        ) : (
          <p>{t("Aucune information disponible pour cette affectation.")}</p>
        )}
      </div>
    </Modal>
  );
}