import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { Activity, ArrowLeft, MapPinned, Pencil, UserRound } from "lucide-react";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import "./Agent.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type AgentRecord = {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  reference: string;
  is_active: boolean;
  created_at?: string;
  zones_assignees?: Array<{ id: number; nom: string }>;
};

export default function AgentDetail() {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const { permissions = [] } = useOutletContext<{ permissions?: string[] }>();
  const [agent, setAgent] = useState<AgentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    let active = true;
    api.get<{ agent: AgentRecord }>(`/api/agents/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (active) setAgent(data.agent);
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger le dossier de l’agent.")
          : t("Impossible de charger le dossier de l’agent."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (!id) return <p className="form-error" role="alert">{t("Identifiant de l’agent manquant.")}</p>;
  if (loading) return <Loading label={t("Chargement du dossier de l’agent…")} />;

  return (
    <section className="resource-page agent-page">
      <header className="page-header">
        <div>
          <Link className="agent-back-link" to="/agents"><ArrowLeft size={16} /> {t("Liste des agents")}</Link>
          <h2>{t("Dossier de l’agent")}</h2>
        </div>
        {agent && permissions.includes("agents.edit") && (
          <Link className="btn-secondary" to={`/agents/${agent.id}/edit`}>
            <Pencil size={16} />  {t("Modifier")}
          </Link>
        )}
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      {agent && (
        <>
          <article className="agent-profile-card">
            <span className="agent-avatar agent-avatar-large"><UserRound size={24} /></span>
            <div className="agent-profile-main">
              <h3>{`${agent.prenom ?? ""} ${agent.nom}`.trim()}</h3>
              <p>{agent.email}</p>
              <p className="agent-reference">{agent.reference}</p>
            </div>
            <span className={`agent-status ${agent.is_active ? "is-active" : "is-inactive"}`}>
              {agent.is_active ? t("Compte actif") : t("Compte désactivé")}
            </span>
          </article>

          <div className="agent-detail-grid">
            {permissions.includes("agents.assign_zone") && (
              <Link className="agent-action-card" to={`/agents/${agent.id}/zones`}>
                <MapPinned size={21} />
                <span><strong>{t("Zones d’intervention")}</strong><small>{t("Affecter les zones de collecte")}</small></span>
              </Link>
            )}
            {permissions.includes("agents.view") && (
              <Link className="agent-action-card" to={`/agents/${agent.id}/activity`}>
                <Activity size={21} />
                <span><strong>{t("Activité terrain")}</strong><small>{t("Consulter les contrôles réalisés")}</small></span>
              </Link>
            )}
          </div>

          <section className="agent-assigned-zones">
            <h3>{t("Zones affectées")}</h3>
            {(agent.zones_assignees ?? []).length === 0 ? (
              <p>{t("Aucune zone n’est affectée à cet agent.")}</p>
            ) : (
              <ul>
                {agent.zones_assignees?.map((zone) => <li key={zone.id}>{zone.nom}</li>)}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
