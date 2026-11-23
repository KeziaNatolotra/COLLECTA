import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import PageStatistics from "@/components/ui/PageStatistics";
import PaginationControls from "@/components/ui/PaginationControls";
import api from "@/services/api";
import "@/features/users/pages/UserModals.css";
import "./Agent.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface Activity {
  id: number;
  type: "collecte" | "controle";
  montant: number | string | null;
  date: string;
  contribuable?: {
    raison_sociale?: string | null;
    nom?: string | null;
    prenom?: string | null;
  };
  description?: string | null;
  statut: string;
}

interface ActivityResponse {
  activities: Activity[];
  summary: {
    total_activities: number;
    collectes: number;
    controles: number;
  };
  pagination: {
    current_page: number;
    has_more_pages: boolean;
  };
}

export default function AgentActivity() {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [summary, setSummary] = useState<ActivityResponse["summary"]>({
    total_activities: 0,
    collectes: 0,
    controles: 0,
  });
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loadedPage, setLoadedPage] = useState<number | null>(null);
  const [error, setError] = useState("");
  const loading = loadedPage !== page;

  const closeModal = () => navigate(id ? `/agents/${id}` : "/agents");

  useEffect(() => {
    if (!id) return;

    let active = true;
    api
      .get<ActivityResponse>(`/api/agents/${encodeURIComponent(id)}/activity`, { params: { page } })
      .then((response) => {
        if (!active) return;
        setActivities(response.data.activities);
        setSummary(response.data.summary);
        setHasMorePages(response.data.pagination.has_more_pages);
        setError("");
        setLoadedPage(page);
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setActivities([]);
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger l'activité de l'agent.")
            : t("Impossible de charger l'activité de l'agent."),
        );
        setLoadedPage(page);
      });

    return () => {
      active = false;
    };
  }, [id, page, t]);

  const formatDate = (date: string) =>
    new Date(date).toLocaleString(localeForLanguage(language));
  const displayError = id ? error : "Identifiant de l'agent manquant.";

  return (
    <Modal
      open
      title={t("Activité de l'agent")}
      className="user-modal-panel agent-modal-panel agent-activity-modal"
      onClose={closeModal}
    >
      <div className="user-modal-content agent-activity-content">
        <p className="user-modal-description">
          
          {t("Historique des contrôles et des collectes effectués par cet agent.")}
        </p>

        {displayError && (
          <div className="user-modal-alert is-error" role="alert">
            {displayError}
          </div>
        )}

        {!id ? null : loading ? (
          <p className="user-modal-status" role="status">
            
            {t("Chargement de l'activité…")}
          </p>
        ) : !displayError ? (
          <>
            <PageStatistics
              items={[
                { label: "Total activités", value: summary.total_activities },
                { label: "Collectes", value: summary.collectes },
                { label: "Contrôles", value: summary.controles },
              ]}
            />

            {activities.length === 0 ? (
              <p className="user-modal-empty">{t("Aucune activité enregistrée.")}</p>
            ) : (
              <div className="table-container agent-activity-table">
                <table>
                  <thead>
                    <tr>
                      <th>{t("Date")}</th>
                      <th>{t("Type")}</th>
                      <th>{t("Contribuable")}</th>
                      <th>{t("Montant / Détails")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map((activity) => (
                      <tr key={`${activity.type}-${activity.id}`}>
                        <td>{formatDate(activity.date)}</td>
                        <td>{t(activity.type === "collecte" ? "Collecte" : "Contrôle")}</td>
                        <td>
                          {activity.contribuable?.raison_sociale ||
                            `${activity.contribuable?.prenom ?? ""} ${activity.contribuable?.nom ?? ""}`.trim() ||
                            "—"}
                        </td>
                        <td>
                          {activity.montant != null
                            ? `${activity.montant} Ar`
                            : null}
                          {activity.description && <span className="agent-activity-description">{activity.description}</span>}
                          {activity.statut && <span className="agent-activity-status">{t(activity.statut)}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {activities.length > 0 && (
              <PaginationControls
                page={page}
                hasNextPage={hasMorePages}
                onPageChange={(nextPage) => {
                  setError("");
                  setPage(nextPage);
                }}
              />
            )}
          </>
        ) : null}

        <div className="user-modal-actions">
          <button
            className="user-modal-button is-secondary"
            type="button"
            onClick={closeModal}
          >
            
            {t("Fermer")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
