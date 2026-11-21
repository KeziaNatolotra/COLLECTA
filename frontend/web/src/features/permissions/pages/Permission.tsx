import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { KeyRound, Search, ShieldCheck } from "lucide-react";
import {
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import api from "@/services/api";
import PageStatistics from "@/components/ui/PageStatistics";
import "./Permissions.css";
import "@/features/users/pages/UserModals.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Permission {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
}

interface PermissionContext {
  permissions?: string[];
  user?: { role?: string };
}

export default function Permission() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const context = useOutletContext<PermissionContext>();
  const canManage =
    context.user?.role === "administrateur" &&
    (context.permissions?.includes("permissions.manage") ?? false);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [search, setSearch] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const lastPath = useRef<string | null>(null);
  const loading = !loaded;

  useEffect(() => {
    const shouldLoad =
      !loaded || (location.pathname === "/permissions" && lastPath.current !== "/permissions");
    lastPath.current = location.pathname;
    if (!shouldLoad) return;

    let active = true;

    api
      .get<Permission[] | { permissions?: Permission[] }>("/api/permissions")
      .then(({ data }) => {
        if (!active) return;
        setPermissions(Array.isArray(data) ? data : data.permissions ?? []);
        setError("");
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de récupérer les permissions.")
            : t("Impossible de récupérer les permissions."),
        );
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [loaded, location.pathname]);

  const filteredPermissions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return permissions;

    return permissions.filter((permission) =>
      `${permission.nom} ${permission.description ?? ""}`
        .toLocaleLowerCase("fr")
        .includes(query),
    );
  }, [permissions, search]);

  return (
    <section className="permissions-page">
      <header className="permissions-page-header">
        <div>
          <h1>{t("Permissions")}</h1>
          <p>{t("Consultez les accès disponibles et gérez les droits par rôle.")}</p>
        </div>
        <div className="permissions-page-actions">
          {canManage && (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate("/permissions/roles")}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                
                {t("Gérer les permission")}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigate("/permissions/create")}
              >
                
                {t("+ Ajouter une permission")}
              </button>
            </>
          )}
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      {!error && (
        <>
          <div className="permissions-toolbar">
            <label className="permissions-search">
              <Search size={17} aria-hidden="true" />
              <input
                aria-label={t("Rechercher une permission")}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("Rechercher par code ou description…")}
                value={search}
              />
            </label>
            {!loading && (
              <span>
                {filteredPermissions.length}  {t("permission")}
                {filteredPermissions.length === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {!loading && (
            <PageStatistics items={[
              { label: "Permissions affichées", value: filteredPermissions.length },
              { label: "Actives", value: filteredPermissions.filter((permission) => permission.is_active).length },
              { label: "Inactives", value: filteredPermissions.filter((permission) => !permission.is_active).length },
              { label: "Avec description", value: filteredPermissions.filter((permission) => Boolean(permission.description?.trim())).length },
            ]} />
          )}

          {loading ? (
            <p className="permissions-status" role="status">
              
              {t("Chargement des permissions…")}
            </p>
          ) : filteredPermissions.length === 0 ? (
            <p className="permissions-empty">
              {permissions.length === 0
                ? t("Aucune permission n’est enregistrée.")
                : t("Aucune permission ne correspond à cette recherche.")}
            </p>
          ) : (
            <div className="table-container permissions-table">
              <table>
                <thead>
                  <tr>
                    <th>{t("Code")}</th>
                    <th>{t("Description")}</th>
                    <th>{t("Statut")}</th>
                    <th>{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPermissions.map((permission) => (
                    <tr key={permission.id}>
                      <td>
                        <span className="permissions-code">
                          <KeyRound size={14} aria-hidden="true" />
                          {permission.nom}
                        </span>
                      </td>
                      <td>{permission.description || "—"}</td>
                      <td>
                        <span
                          className={`permissions-status-badge ${
                            permission.is_active ? "is-active" : "is-inactive"
                          }`}
                        >
                          {permission.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="permissions-row-actions">
                          <button
                            type="button"
                            onClick={() => navigate(`/permissions/${permission.id}`)}
                          >
                            
                            {t("Détail")}
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/permissions/${permission.id}/edit`)
                              }
                            >
                              
                              {t("Modifier")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Outlet context={context} key={location.pathname} />
    </section>
  );
}
