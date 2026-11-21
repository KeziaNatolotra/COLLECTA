import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/ui/Loading";
import api from "@/services/api";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

type Frequency =
  | "journaliere"
  | "hebdomadaire"
  | "mensuelle"
  | "trimestrielle"
  | "semestrielle"
  | "annuelle"
  | "ponctuelle"
  | "personnalisee";

interface Periodicite {
  id: number;
  code: string;
  libelle: string;
  frequence: Frequency;
  jour_echeance: number | null;
  mois_echeance: number | null;
  delai_echeance_jours: number;
  date_debut: string | null;
  date_fin: string | null;
  regles_echeance: string | Record<string, unknown> | null;
  description: string | null;
  is_active: boolean;
}

const frequencyLabels: Record<Frequency, string> = {
  journaliere: "Journalière",
  hebdomadaire: "Hebdomadaire",
  mensuelle: "Mensuelle",
  trimestrielle: "Trimestrielle",
  semestrielle: "Semestrielle",
  annuelle: "Annuelle",
  ponctuelle: "Ponctuelle",
  personnalisee: "Personnalisée",
};

function formatValue(value: string | number | null | undefined): string {
  return value == null || value === "" ? "—" : String(value);
}

function formatDate(value: string | null, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

function getRules(value: Periodicite["regles_echeance"]): string {
  if (!value) return "—";
  let rules: unknown = value;
  if (typeof value === "string") {
    try {
      rules = JSON.parse(value);
    } catch {
      return value;
    }
  }
  return JSON.stringify(rules, null, 2);
}

export default function PeriodiciteDetail() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<{
    id: string;
    periodicite: Periodicite | null;
    error: string;
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    api
      .get<Periodicite>(`/api/periodicites/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (active) setResult({ id, periodicite: data, error: "" });
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        const error = axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
            "Impossible de charger le détail de la périodicité."
          : "Impossible de charger le détail de la périodicité.";
        setResult({ id, periodicite: null, error });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const matchingResult = id && result?.id === id ? result : null;
  const periodicite = matchingResult?.periodicite ?? null;
  const loading = Boolean(id && !matchingResult);
  const error = !id
    ? "Identifiant de la périodicité manquant."
    : matchingResult?.error ?? "";

  return (
    <Modal
      open
      title={
        periodicite
          ? `Détail : ${periodicite.libelle}`
          : t("Détail de la périodicité")
      }
      className="user-modal-panel periodicite-modal-panel periodicite-detail-modal"
      onClose={() => navigate("/periodicites")}
    >
      <div className="periodicite-modal-content">
        {loading ? (
          <Loading label={t("Chargement du détail de la périodicité...")} />
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : periodicite ? (
          <>
            <p className="user-modal-description">
              
              {t("Paramètres de fréquence et d’échéance associés à cette périodicité.")}
            </p>
            <dl className="periodicite-detail-grid">
              <div><dt>{t("Code")}</dt><dd>{periodicite.code}</dd></div>
              <div><dt>{t("Libellé")}</dt><dd>{periodicite.libelle}</dd></div>
              <div>
                <dt>{t("Fréquence")}</dt>
                <dd>{frequencyLabels[periodicite.frequence] ? t(frequencyLabels[periodicite.frequence]) : periodicite.frequence}</dd>
              </div>
              <div><dt>{t("Jour d’échéance")}</dt><dd>{formatValue(periodicite.jour_echeance)}</dd></div>
              <div><dt>{t("Mois d’échéance")}</dt><dd>{formatValue(periodicite.mois_echeance)}</dd></div>
              <div><dt>{t("Délai supplémentaire")}</dt><dd>{periodicite.delai_echeance_jours} {t("jours")}</dd></div>
              <div><dt>{t("Date de début")}</dt><dd>{formatDate(periodicite.date_debut, locale)}</dd></div>
              <div><dt>{t("Date de fin")}</dt><dd>{formatDate(periodicite.date_fin, locale)}</dd></div>
              <div><dt>{t("Description")}</dt><dd>{formatValue(periodicite.description)}</dd></div>
              <div><dt>{t("Statut")}</dt><dd>{t(periodicite.is_active ? "Actif" : "Inactif")}</dd></div>
              <div className="periodicite-detail-full">
                <dt>{t("Règles d’échéance")}</dt>
                <dd><pre>{getRules(periodicite.regles_echeance)}</pre></dd>
              </div>
            </dl>
            <footer className="periodicite-modal-actions">
              <Link className="is-secondary" to={`/periodicites/${periodicite.id}/edit`}>
                
                {t("Modifier")}
              </Link>
              <button
                className="is-primary"
                type="button"
                onClick={() => navigate("/periodicites")}
              >
                
                {t("Fermer")}
              </button>
            </footer>
          </>
        ) : (
          <p>{t("Aucun détail disponible pour cette périodicité.")}</p>
        )}
      </div>
    </Modal>
  );
}
