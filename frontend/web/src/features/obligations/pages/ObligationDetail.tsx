import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/ui/Loading";
import "./Obligation.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface ObligationDetailRecord {
  id: number;
  taxe: { id: number; libelle: string; code?: string | null } | null;
  contribuable: { id: number; nom: string; prenom: string | null } | null;
  periode_debut: string | null;
  periode_fin: string | null;
  date_echeance: string | null;
  montant_du: number | string | null;
  montant_paye: number | string | null;
  statut: string | null;
  observations: string | null;
  affectation_id: number | null;
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

function formatAmount(value: number | string | null | undefined, locale: string): string {
  if (value == null || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${new Intl.NumberFormat(locale).format(amount)} Ar`
    : `${value} Ar`;
}

export default function ObligationDetail() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<{ id: string; obligation: ObligationDetailRecord | null; error: string } | null>(null);

  useEffect(() => {
    if (!id || !/^\d+$/.test(id)) return;

    let active = true;

    api
      .get<ObligationDetailRecord>(`/api/obligations/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        setResult({ id, obligation: data, error: "" });
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        const error = axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? "Impossible de charger le détail de l’obligation."
          : "Impossible de charger le détail de l’obligation.";
        setResult({ id, obligation: null, error });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const matchingResult = id && result?.id === id ? result : null;
  const obligation = matchingResult?.obligation ?? null;
  const invalidId = Boolean(id && !/^\d+$/.test(id));
  const loading = Boolean(id && !invalidId && !matchingResult);
  const error = !id
    ? "Identifiant de l’obligation manquant."
    : invalidId
      ? "Identifiant de l’obligation invalide."
      : matchingResult?.error ?? "";

  const contribuableLabel = obligation?.contribuable
    ? [obligation.contribuable.prenom, obligation.contribuable.nom].filter(Boolean).join(" ") || "—"
    : "—";

  return (
    <Modal
      open
      title={obligation ? `Détail : ${obligation.taxe?.libelle ?? "Obligation"}` : t("Détail de l’obligation")}
      className="user-modal-panel obligation-modal-panel"
      onClose={() => navigate("/obligations")}
    >
      <div className="obligation-modal-content">
        {loading ? (
          <Loading label={t("Chargement du détail de l’obligation...")} />
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : obligation ? (
          <>
            <p className="obligation-modal-description">
              
              {t("Informations détaillées sur cette obligation, son montant et sa période de facturation.")}
            </p>
            <dl className="obligation-detail-grid">
              <div><dt>{t("Taxe")}</dt><dd>{obligation.taxe?.libelle ?? "—"}</dd></div>
              <div><dt>{t("Code")}</dt><dd>{obligation.taxe?.code ?? "—"}</dd></div>
              <div><dt>{t("Contribuable")}</dt><dd>{contribuableLabel}</dd></div>
              <div><dt>{t("Période")}</dt><dd>{obligation.periode_debut ? `${obligation.periode_debut} → ${obligation.periode_fin ?? "—"}` : "—"}</dd></div>
              <div><dt>{t("Échéance")}</dt><dd>{formatDate(obligation.date_echeance, locale)}</dd></div>
              <div><dt>{t("Montant dû")}</dt><dd>{formatAmount(obligation.montant_du, locale)}</dd></div>
              <div><dt>{t("Montant payé")}</dt><dd>{formatAmount(obligation.montant_paye, locale)}</dd></div>
              <div><dt>{t("Statut")}</dt><dd>{obligation.statut ?? "—"}</dd></div>
              <div style={{ gridColumn: "1 / -1" }}><dt>{t("Observations")}</dt><dd>{obligation.observations ?? "—"}</dd></div>
            </dl>
            <footer className="obligation-modal-actions">
              <Link className="btn-secondary" to="/obligations">
                
                {t("Fermer")}
              </Link>
              <button className="btn-primary" type="button" onClick={() => navigate("/obligations")}>
                OK
              </button>
            </footer>
          </>
        ) : (
          <p>{t("Aucune information disponible pour cette obligation.")}</p>
        )}
      </div>
    </Modal>
  );
}