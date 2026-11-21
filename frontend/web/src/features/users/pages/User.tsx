import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import api from "@/services/api";
import { confirmAction, notify } from "@/services/alerts";
import PaginationControls from "@/components/ui/PaginationControls";
import "./UserModals.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

function User() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("tous");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.get("/api/users", { params: { page } });

      setUsers(response.data.users || []);
      setHasMorePages(response.data.pagination?.has_more_pages === true);
    } catch (error: any) {
      console.error("Erreur lors de la récupération des utilisateurs :", error);

      if (error.response?.status === 403) {
        setMessage(t("Vous n'avez pas l'autorisation d'accéder à cette page."));
      } else {
        setMessage(t("Impossible de récupérer les utilisateurs."));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchUsers();
  }, [page]);

  const handleToggleStatus = async (user: User) => {
    const action = user.is_active ? "désactiver" : "activer";

    const confirmed = await confirmAction(
      `${action === t("désactiver") ? t("Désactiver") : "Activer"} ce compte ?`,
      `Confirmer l’action pour ${user.nom} ${user.prenom} ?`,
      action === t("désactiver") ? t("Désactiver") : "Activer"
    );

    if (!confirmed) return;

    try {
      await api.patch(`/api/users/${user.id}/toggle-status`);

      setMessage(
        user.is_active
          ? t("Utilisateur désactivé avec succès.")
          : t("Utilisateur activé avec succès.")
      );

      void notify.success(
        user.is_active ? t("Compte désactivé") : t("Compte activé"),
        `${user.nom} ${user.prenom}`
      );

      fetchUsers();
    } catch (error: any) {
      console.error("Erreur lors de la modification du statut :", error);

      if (error.response?.status === 403) {
        setMessage(
          error.response?.data?.message || t("Vous n'avez pas l'autorisation.")
        );
      } else {
        setMessage(t("Impossible de modifier le statut de l'utilisateur."));
      }
    }
  };

  const filteredUsers = users.filter((user) => {
    const searchValue = search.toLowerCase().trim();

    const matchesSearch =
      searchValue === "" ||
      user.nom.toLowerCase().includes(searchValue) ||
      user.prenom.toLowerCase().includes(searchValue) ||
      user.email.toLowerCase().includes(searchValue) ||
      user.role.toLowerCase().includes(searchValue);

    const matchesStatus =
      statusFilter === "tous" ||
      (statusFilter === "actifs" && user.is_active) ||
      (statusFilter === "inactifs" && !user.is_active);

    return matchesSearch && matchesStatus;
  });

  const formatRole = (role: string) => {
    switch (role) {
      case "administrateur":
        return t("Administrateur");
      case "responsable_commune":
        return t("Responsable commune");
      case "responsable_financière":
        return t("Responsable financière");
      case "agent_collecteur":
        return t("Agent collecteur");
      case "contribuables":
        return t("Contribuable");
      default:
        return role;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(localeForLanguage(language));
  };

  const total = users.length;
  const actifs = users.filter((u) => u.is_active).length;
  const inactifs = users.filter((u) => !u.is_active).length;
  const resultats = filteredUsers.length;

  return (
    <>
      <style>{`
        .user-page {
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

        .user-page,
        .user-page * {
          box-sizing: border-box;
        }

        .user-page .content {
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
          padding: 28px 32px 48px;
        }

        .user-page .page-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 28px;
        }

        .user-page .page-heading h1 {
          margin: 0;
          font-size: 26px;
          font-weight: 600;
          letter-spacing: -0.02em;
        }

        .user-page .page-heading p {
          margin: 4px 0 0;
          color: var(--text-muted);
        }

        .user-page .btn-primary {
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

        .user-page .btn-primary:hover {
          background: var(--primary-dark);
        }

        .user-page .alert {
          margin-bottom: 16px;
          padding: 12px 14px;
          border: 1px solid var(--border);
          border-radius: 6px;
        }

        .user-page .alert-error {
          border-color: #fecaca;
          background: #fef2f2;
          color: var(--danger);
        }

        .user-page .alert-success {
          border-color: #bbf7d0;
          background: #f0fdf4;
          color: var(--success);
        }

        .user-page .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }

        .user-page .stat-card {
          padding: 18px 20px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: #fff;
        }

        .user-page .stat-card-title {
          margin-bottom: 4px;
          color: var(--text-muted);
          font-size: 12px;
        }

        .user-page .stat-card-value {
          font-size: 24px;
          font-weight: 600;
        }

        .user-page .filter-card {
          display: flex;
          align-items: flex-end;
          gap: 16px;
          margin-bottom: 20px;
          padding: 18px 20px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: #fff;
        }

        .user-page .filter-group {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 5px;
          min-width: 180px;
        }

        .user-page .filter-group label {
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 500;
        }

        .user-page .filter-group input,
        .user-page .filter-group select {
          width: 100%;
          height: 40px;
          padding: 0 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: #fff;
          color: var(--text);
          font: inherit;
        }

        .user-page .filter-group input:focus,
        .user-page .filter-group select:focus {
          border-color: var(--primary);
          outline: 2px solid #dbeafe;
        }

        .user-page .btn-secondary {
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

        .user-page .btn-secondary:hover {
          background: #f9fafb;
        }

        .user-page .table-card {
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: #fff;
        }

        .user-page .table-wrapper {
          overflow-x: auto;
        }

        .user-page table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
          text-align: left;
        }

        .user-page th {
          padding: 14px 18px;
          border-bottom: 1px solid var(--border);
          background: #f9fafb;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
        }

        .user-page td {
          padding: 16px 18px;
          border-bottom: 1px solid var(--border);
          vertical-align: middle;
        }

        .user-page tr:last-child td {
          border-bottom: 0;
        }

        .user-page tbody tr:hover {
          background: #fafafa;
        }

        .user-page .user-name {
          font-weight: 600;
        }

        .user-page .role-badge {
          display: inline-flex;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          background: #e0e7ff;
          color: var(--primary);
        }

        .user-page .status {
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

        .user-page .status.active {
          background: #f0fdf4;
          color: var(--success);
        }

        .user-page .status::before {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
          content: "";
        }

        .user-page .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .user-page .btn-sm {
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

        .user-page .btn-sm:hover {
          border-color: #bfdbfe;
          background: #eff6ff;
          color: var(--primary);
        }

        .user-page .btn-sm.danger:hover {
          border-color: #fecaca;
          background: #fef2f2;
          color: var(--danger);
        }

        .user-page .empty-state,
        .user-page .loading {
          padding: 56px 20px;
          color: var(--text-muted);
          text-align: center;
        }

        .user-page .empty-state h3 {
          margin: 0 0 6px;
          color: var(--text);
          font-size: 16px;
          font-weight: 600;
        }

        @media (max-width: 900px) {
          .user-page .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 640px) {
          .user-page .content {
            padding: 20px 16px 32px;
          }

          .user-page .page-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .user-page .filter-card {
            align-items: stretch;
            flex-direction: column;
          }

          .user-page .filter-group {
            min-width: 0;
          }
        }
      `}</style>

      <div className="user-page">
        <div className="content">
          {/* En-tête */}
          <header className="page-heading">
            <div>
              <h1>{t("Utilisateurs")}</h1>
              <p>{t("Gestion des comptes utilisateurs du système.")}</p>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate("/users/create")}
            >
              
              {t("+ Ajouter un utilisateur")}
            </button>
          </header>

          {/* Message */}
          {message && (
            <div
              className={`alert ${
                message.includes("Impossible") ||
                message.includes("autorisation") ||
                message.includes("n'avez pas")
                  ? "alert-error"
                  : "alert-success"
              }`}
            >
              {message}
            </div>
          )}

          {loading ? (
            <div className="loading">{t("Chargement des utilisateurs...")}</div>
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
                    placeholder={t("Nom, prénom, email, rôle...")}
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
                  {filteredUsers.length === 0 ? (
                    <div className="empty-state">
                      <h3>{t("Aucun utilisateur trouvé")}</h3>
                      <p>
                        {search || statusFilter !== "tous"
                          ? t("Aucun utilisateur ne correspond aux critères sélectionnés.")
                          : t("Aucun utilisateur n'est encore enregistré.")}
                      </p>
                    </div>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>{t("Nom")}</th>
                          <th>{t("Prénom")}</th>
                          <th>{t("Email")}</th>
                          <th>{t("Rôle")}</th>
                          <th>{t("Statut")}</th>
                          <th>{t("Date de création")}</th>
                          <th>{t("Actions")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((user) => (
                          <tr key={user.id}>
                            <td className="user-name">{user.nom}</td>
                            <td>{user.prenom}</td>
                            <td>{user.email}</td>
                            <td>
                              <span className="role-badge">
                                {formatRole(user.role)}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`status ${
                                  user.is_active ? "active" : ""
                                }`}
                              >
                                {user.is_active ? t("Actif") : t("Inactif")}
                              </span>
                            </td>
                            <td>{formatDate(user.created_at)}</td>
                            <td>
                              <div className="actions">
                                <button
                                  type="button"
                                  className="btn-sm"
                                  onClick={() =>
                                    navigate(`/users/${user.id}`)
                                  }
                                >
                                  
                                  {t("Voir")}
                                </button>

                                <button
                                  type="button"
                                  className="btn-sm"
                                  onClick={() =>
                                    navigate(`/users/${user.id}/edit`)
                                  }
                                >
                                  
                                  {t("Modifier")}
                                </button>

                                <button
                                  type="button"
                                  className={`btn-sm ${
                                    user.is_active ? "danger" : ""
                                  }`}
                                  onClick={() => handleToggleStatus(user)}
                                >
                                  {user.is_active ? t("Désactiver") : "Activer"}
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

export default User;