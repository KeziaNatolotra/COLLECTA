import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import PageStatistics from "@/components/ui/PageStatistics";
import api from "@/services/api";
import "@/features/users/pages/UserModals.css";
import "./Agent.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface Activity {
  id: number;
  type: string;
  montant?: number | string;
  date: string;
  contribuable?: { raison_sociale: string };
  description?: string;
}

export default function AgentActivity() {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const closeModal = () => navigate(id ? `/agents/${id}` : "/agents");

  useEffect(() => {
    if (!id) return;

    let active = true;
    api
      .get(`/api/agents/${encodeURIComponent(id)}/activity`)
      .then((response) => {
        if (active) setActivities(response.data.activities ?? []);
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger l'activité de l'agent.")
            : t("Impossible de charger l'activité de l'agent."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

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
                { label: "Total activités", value: activities.length },
                {
                  label: "Collectes",
                  value: activities.filter((activity) => activity.type === "collecte").length,
                },
                {
                  label: "Contrôles",
                  value: activities.filter((activity) => activity.type === "controle").length,
                },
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
                      <tr key={activity.id}>
                        <td>{formatDate(activity.date)}</td>
                        <td>{activity.type}</td>
                        <td>{activity.contribuable?.raison_sociale ?? "—"}</td>
                        <td>
                          {activity.montant
                            ? `${activity.montant} Ar`
                            : activity.description ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
