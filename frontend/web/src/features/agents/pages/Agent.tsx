import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { MapPinned, Search, UserRound } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import "./Agent.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type AgentRecord = {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  reference: string;
  is_active: boolean;
  zones_assignees?: Array<{ id: number; nom: string }>;
};

export default function Agent() {
  const { t } = useLanguage();
  const { permissions = [] } = useOutletContext<{ permissions?: string[] }>();
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/api/agents", { params: { page } })
      .then(({ data }) => {
        if (active) {
          setAgents(Array.isArray(data.data) ? data.data : []);
          setHasMorePages(data.next_page_url != null);
        }
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger les agents.")
          : t("Impossible de charger les agents."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return agents;
    return agents.filter((agent) =>
      `${agent.prenom ?? ""} ${agent.nom} ${agent.email} ${agent.reference} ${agent.zones_assignees?.map((zone) => zone.nom).join(" ") ?? ""}`
        .toLocaleLowerCase("fr")
        .includes(query),
    );
  }, [agents, search]);

  return (
    <section className="resource-page agent-page">
      <header className="page-header">
        <div>
          <h2>{t("Agents collecteurs")}</h2>
          <p>{t("Gérez les comptes des agents, leurs zones d’intervention et leur activité terrain.")}</p>
        </div>

      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      <label className="agent-search">
        <Search size={17} aria-hidden="true" />
        <input
          aria-label={t("Rechercher un agent ou une zone")}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder={t("Nom, e-mail ou zone…")}
          value={search}
        />
      </label>

      {!loading && !error && (
        <PageStatistics items={[
          { label: "Agents affichés", value: filteredAgents.length },
          { label: "Actifs", value: filteredAgents.filter((agent) => agent.is_active).length },
          { label: "Inactifs", value: filteredAgents.filter((agent) => !agent.is_active).length },
          { label: "Avec zone affectée", value: filteredAgents.filter((agent) => (agent.zones_assignees?.length ?? 0) > 0).length },
          { label: "Sans zone affectée", value: filteredAgents.filter((agent) => (agent.zones_assignees?.length ?? 0) === 0).length },
        ]} />
      )}

      {loading ? (
        <Loading label={t("Chargement des agents…")} />
      ) : filteredAgents.length === 0 ? (
        <div className="agent-empty">
          <UserRound size={25} />
          <p>{search ? t("Aucun agent ne correspond à cette recherche.") : t("Aucun agent collecteur n’est enregistré.")}</p>
          {!search && permissions.includes("agents.create") && (
            <Link className="btn-primary" to="/agents/create">{t("Créer le premier agent")}</Link>
          )}
        </div>
      ) : (
        <div className="agent-grid">
          {filteredAgents.map((agent) => {
            const agentName = `${agent.prenom ?? ""} ${agent.nom}`.trim();
            const zones = agent.zones_assignees ?? [];
            return (
              <article className="agent-card" key={agent.id}>
                <div className="agent-card-header">
                  <span className="agent-avatar" aria-hidden="true">
                    {agentName.slice(0, 1).toLocaleUpperCase("fr")}
                  </span>
                  <span className={`agent-status ${agent.is_active ? "is-active" : "is-inactive"}`}>
                    {agent.is_active ? t("Actif") : t("Désactivé")}
                  </span>
                </div>
                <h3>{agentName}</h3>
                <p className="agent-email">{agent.email}</p>
                <p className="agent-reference">{agent.reference}</p>
                <div className="agent-zone-summary">
                  <MapPinned size={16} aria-hidden="true" />
                  <span>
                    {zones.length === 0
                      ? t("Aucune zone affectée")
                      : `${zones.length} zone${zones.length > 1 ? "s" : ""} : ${zones.map((zone) => zone.nom).join(", ")}`}
                  </span>
                </div>
                <Link className="agent-card-link" to={`/agents/${agent.id}`}>
                  
                  {t("Ouvrir le dossier")} <span aria-hidden="true">→</span>
                </Link>
              </article>
            );
          })}
        </div>
      )}
      {!loading && (
        <PaginationControls
          page={page}
          hasNextPage={hasMorePages}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
