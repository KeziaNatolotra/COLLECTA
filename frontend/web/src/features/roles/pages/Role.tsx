import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import api from "@/services/api";
import PaginationControls from "@/components/ui/PaginationControls";
import "@/features/users/pages/UserModals.css";
import "./RoleModals.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Role {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

function Role() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("tous");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const [error, setError] = useState("");
  const loading = loadedPath !== location.pathname;

  useEffect(() => {
    let active = true;
    const path = location.pathname;

    api
      .get("/api/roles", { params: { page } })
      .then((response) => {
        if (!active) return;
        setRoles(response.data.roles || []);
        setHasMorePages(response.data.pagination?.has_more_pages === true);
        setError("");
      })
      .catch((err: any) => {
        if (!active) return;
        setError(
          err.response?.data?.message || t("Impossible de récupérer les rôles.")
        );
      })
      .finally(() => {
        if (active) setLoadedPath(path);
      });

    return () => {
      active = false;
    };
  }, [location.pathname, page]);

  const formatRole = (role: string) => {
    switch (role) {
      case "administrateur":
        return t("Administrateur");
      case "responsable_financière":
        return t("Responsable financière");
      case "responsable_commune":
        return t("Responsable commune");
      case "agent_collecteur":
        return t("Agent collecteur");
      case "contribuable":
        return t("Contribuable");
      default:
        return role;
    }
  };

  const filteredRoles = roles.filter((role) => {
    const text = `${role.nom} ${role.description || ""}`.toLowerCase();
    const matchesSearch = text.includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "tous" ||
      (statusFilter === "actifs" && role.is_active) ||
      (statusFilter === "inactifs" && !role.is_active);

    return matchesSearch && matchesStatus;
  });

  const total = roles.length;
  const actifs = roles.filter((r) => r.is_active).length;
  const inactifs = roles.filter((r) => !r.is_active).length;
  const resultats = filteredRoles.length;

  return (
    <>
      <style>{`
        .roles-page {
          --primary: #2563eb;
          --primary-dark: #1d4ed8;
          --text: #1f2937;
          --text-muted: #6b7280;
          --border: #e5e7eb;
          --danger: #b91c1c;
          --success: #15803d;
          --radius: 8px;
          color: var(--text);
          font-family: inherit;
          font-size: 14px;
          line-height: 1.5;
        }

        .roles-page,
        .roles-page * {
          box-sizing: border-box;
        }

        .roles-page .content {
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
          padding: 28px 32px 48px;
        }

        .roles-page .page-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 28px;
        }

        .roles-page .page-heading h1 {
          margin: 0;
          font-size: 26px;
          font-weight: 600;
          letter-spacing: -0.02em;
        }

        .roles-page .page-heading p {
          margin: 4px 0 0;
          color: var(--text-muted);
        }

        .roles-page .btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 40px;
          padding: 0 16px;
          border: 0;
          border-radius: 6px;
          background: var(--primary);
          color: #fff;
          font: inherit;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
        }

        .roles-page .btn-primary:hover {
          background: var(--primary-dark);
        }

        .roles-page .alert {
          margin-bottom: 16px;
          padding: 12px 14px;
          border: 1px solid var(--border);
          border-radius: 6px;
        }

        .roles-page .alert-error {
          border-color: #fecaca;
          background: #fef2f2;
          color: var(--danger);
        }

        .roles-page .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }

        .roles-page .stat-card {
          padding: 18px 20px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: #fff;
        }

        .roles-page .stat-card-title {
          margin-bottom: 4px;
          color: var(--text-muted);
          font-size: 12px;
        }

        .roles-page .stat-card-value {
          font-size: 24px;
          font-weight: 600;
        }

        .roles-page .filter-card {
          display: flex;
          align-items: flex-end;
          gap: 16px;
          margin-bottom: 20px;
          padding: 18px 20px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: #fff;
        }

        .roles-page .filter-group {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 5px;
          min-width: 180px;
        }

        .roles-page .filter-group label {
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 500;
        }

        .roles-page .filter-group input,
        .roles-page .filter-group select {
          width: 100%;
          height: 40px;
          padding: 0 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: #fff;
          color: var(--text);
          font: inherit;
        }

        .roles-page .filter-group input:focus,
        .roles-page .filter-group select:focus {
          border-color: var(--primary);
          outline: 2px solid #dbeafe;
        }

        .roles-page .btn-secondary {
          min-height: 40px;
          padding: 0 14px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: #fff;
          color: var(--text);
          font: inherit;
          cursor: pointer;
          white-space: nowrap;
        }

        .roles-page .btn-secondary:hover {
          background: #f9fafb;
        }

        .roles-page .table-card {
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: #fff;
        }

        .roles-page .table-wrapper {
          overflow-x: auto;
        }

        .roles-page table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
          text-align: left;
        }

        .roles-page th {
          padding: 14px 18px;
          border-bottom: 1px solid var(--border);
          background: #f9fafb;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
        }

        .roles-page td {
          padding: 16px 18px;
          border-bottom: 1px solid var(--border);
          vertical-align: middle;
        }

        .roles-page tr:last-child td {
          border-bottom: 0;
        }

        .roles-page tbody tr:hover {
          background: #fafafa;
        }

        .roles-page .status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 999px;
          background: #f3f4f6;
          color: var(--text-muted);
          font-size: 12px;
          white-space: nowrap;
        }

        .roles-page .status.active {
          background: #f0fdf4;
          color: var(--success);
        }

        .roles-page .status::before {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
          content: "";
        }

        .roles-page .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .roles-page .btn-sm {
          min-height: 32px;
          padding: 0 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: #fff;
          color: var(--text);
          font: inherit;
          font-size: 13px;
          cursor: pointer;
          white-space: nowrap;
        }

        .roles-page .btn-sm:hover {
          border-color: #bfdbfe;
          background: #eff6ff;
          color: var(--primary);
        }

        .roles-page .empty-state,
        .roles-page .loading {
          padding: 56px 20px;
          color: var(--text-muted);
          text-align: center;
        }

        .roles-page .empty-state h3 {
          margin: 0 0 6px;
          color: var(--text);
          font-size: 16px;
          font-weight: 600;
        }

        @media (max-width: 900px) {
          .roles-page .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 640px) {
          .roles-page .content {
            padding: 20px 16px 32px;
          }

          .roles-page .page-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .roles-page .filter-card {
            align-items: stretch;
            flex-direction: column;
          }

          .roles-page .filter-group {
            min-width: 0;
          }
        }
      `}</style>

      <div className="roles-page">
        <div className="content">
          {/* En-tête */}
          <header className="page-heading">
            <div>
              <h1>{t("Rôles")}</h1>
              <p>{t("Gestion des rôles et de leurs accès dans le système.")}</p>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate("/roles/create")}
            >
              
              {t("+ Ajouter un rôle")}
            </button>
          </header>

          {/* Erreur */}
          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="loading">{t("Chargement des rôles...")}</div>
          ) : (
            <>
              {/* Statistiques */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-card-title">{t("Total")}</div>
                  <div className="stat-card-value">{total}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-title">{t("Actifs")}</div>
                  <div className="stat-card-value">{actifs}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-title">{t("Inactifs")}</div>
                  <div className="stat-card-value">{inactifs}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-title">{t("Résultats")}</div>
                  <div className="stat-card-value">{resultats}</div>
                </div>
              </div>

              {/* Filtres */}
              <div className="filter-card">
                <div className="filter-group">
                  <label htmlFor="search">{t("Rechercher")}</label>
                  <input
                    id="search"
                    type="text"
                    placeholder={t("Nom ou description du rôle...")}
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>

                <div className="filter-group">
                  <label htmlFor="status">{t("Statut")}</label>
                  <select
                    id="status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="tous">{t("Tous")}</option>
                    <option value="actifs">{t("Actifs")}</option>
                    <option value="inactifs">{t("Inactifs")}</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("tous");
                    setPage(1);
                  }}
                >
                  
                  {t("Réinitialiser")}
                </button>
              </div>

              {/* Tableau */}
              <div className="table-card">
                <div className="table-wrapper">
                  {filteredRoles.length === 0 ? (
                    <div className="empty-state">
                      <h3>{t("Aucun rôle trouvé")}</h3>
                      <p>
                        {search || statusFilter !== "tous"
                          ? t("Aucun rôle ne correspond aux critères sélectionnés.")
                          : t("Aucun rôle n'est encore enregistré.")}
                      </p>
                    </div>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>{t("Nom")}</th>
                          <th>{t("Description")}</th>
                          <th>{t("Statut")}</th>
                          <th>{t("Actions")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRoles.map((role) => (
                          <tr key={role.id}>
                            <td>
                              <strong>{formatRole(role.nom)}</strong>
                            </td>
                            <td>{role.description || "—"}</td>
                            <td>
                              <span
                                className={`status ${
                                  role.is_active ? "active" : ""
                                }`}
                              >
                                {role.is_active ? t("Actif") : t("Inactif")}
                              </span>
                            </td>
                            <td>
                              <div className="actions">
                                <button
                                  type="button"
                                  className="btn-sm"
                                  onClick={() => navigate(`/roles/${role.id}`)}
                                >
                                  
                                  {t("Voir")}
                                </button>
                                <button
                                  type="button"
                                  className="btn-sm"
                                  onClick={() =>
                                    navigate(`/roles/${role.id}/edit`)
                                  }
                                >
                                  
                                  {t("Modifier")}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <PaginationControls
                page={page}
                hasNextPage={hasMorePages}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      <Outlet />
    </>
  );
}

export default Role;