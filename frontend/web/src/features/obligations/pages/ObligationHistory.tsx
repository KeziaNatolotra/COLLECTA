import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import api from "@/services/api";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/ui/Loading";
import PageStatistics from "@/components/ui/PageStatistics";
import "./Obligation.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface ObligationRecord {
  id: number;
  taxe: { id: number; libelle: string; code?: string | null } | null;
  contribuable: { id: number; nom: string; prenom: string | null } | null;
  date_echeance: string | null;
  periode_debut: string | null;
  periode_fin: string | null;
  montant_du: number | string | null;
  statut: string | null;
}

function extractObligations(data: unknown): ObligationRecord[] {
  if (Array.isArray(data)) return data as ObligationRecord[];
  if (data && typeof data === "object") {
    const response = data as Record<string, unknown>;
    if (Array.isArray(response.data)) return response.data as ObligationRecord[];
    if (Array.isArray(response.obligations)) return response.obligations as ObligationRecord[];
  }
  return [];
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(date);
}

function formatAmount(value: number | string | null | undefined, locale: string): string {
  if (value == null || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${new Intl.NumberFormat(locale).format(amount)} Ar`
    : `${value} Ar`;
}

export default function ObligationHistory() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const navigate = useNavigate();
  const [obligations, setObligations] = useState<ObligationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get<unknown>("/api/obligations")
      .then(({ data }) => {
        if (!active) return;
        setObligations(extractObligations(data));
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger l’historique des obligations.")
            : t("Impossible de charger l’historique des obligations."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Modal
      open
      title={t("Historique des obligations")}
      className="user-modal-panel obligation-modal-panel"
      onClose={() => navigate("/obligations")}
    >
      <div className="obligation-modal-content">
        <p className="obligation-modal-description">
          
          {t("Consultez les obligations générées et leurs états de paiement sur la période.")}
        </p>

        {loading ? (
          <Loading label={t("Chargement de l’historique...")} />
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : (
          <>
            <PageStatistics items={[
              { label: "Obligations affichées", value: obligations.length },
              { label: "À régler", value: obligations.filter((item) => ["a_payer", "en_retard", "partiellement_payee"].includes(item.statut ?? "")).length },
              { label: "En retard", value: obligations.filter((item) => item.statut === "en_retard").length },
              { label: "Montant dû", value: formatAmount(obligations.reduce((total, item) => total + Number(item.montant_du ?? 0), 0), locale) },
            ]} />
            {obligations.length === 0 ? (
              <p className="obligation-list-empty">{t("Aucune obligation n’a encore été générée.")}</p>
            ) : (
              <div className="table-container">
                <table className="obligation-table-compact">
                  <thead>
                    <tr>
                      <th>{t("Taxe")}</th>
                      <th>{t("Contribuable")}</th>
                      <th>{t("Échéance")}</th>
                      <th>{t("Montant")}</th>
                      <th>{t("Statut")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {obligations.map((obligation) => {
                      const contribuableLabel = [
                        obligation.contribuable?.prenom,
                        obligation.contribuable?.nom,
                      ]
                        .filter(Boolean)
                        .join(" ") || "—";

                      return (
                        <tr key={obligation.id}>
                          <td>{obligation.taxe?.libelle ?? "—"}</td>
                          <td>{contribuableLabel}</td>
                          <td>{formatDate(obligation.date_echeance, locale)}</td>
                          <td>{formatAmount(obligation.montant_du, locale)}</td>
                          <td>{obligation.statut ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <footer className="obligation-modal-actions">
          <Link className="btn-secondary" to="/obligations">
            
            {t("Fermer")}
          </Link>
        </footer>
      </div>
    </Modal>
  );
}