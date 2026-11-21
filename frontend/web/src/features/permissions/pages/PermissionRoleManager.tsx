import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Role {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
  permissions_count?: number;
}

interface Permission {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
}

const groupNames: Record<string, string> = {
  affectations: "Affectations",
  agents: "Agents",
  audit: "Audit",
  controles: "Contrôles",
  contribuables: "Contribuables",
  exonerations: "Exonérations",
  notifications: "Notifications",
  obligations: "Obligations",
  paiements: "Paiements",
  permissions: "Permissions",
  periodicites: "Périodicités",
  qr: "Codes QR",
  rapports: "Rapports",
  roles: "Rôles",
  taxes: "Taxes",
  users: "Utilisateurs",
};

function PermissionRoleManager() {
  const { t } = useLanguage();
  const { roleId } = useParams();
  const navigate = useNavigate();
  const [roles, setRoles] = useState<Role[]>([]);
  const [role, setRole] = useState<Role | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const requestKey = roleId ? `role:${roleId}` : "roles";
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
  const loading = loadedRequestKey !== requestKey;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      try {
        if (roleId) {
          const { data } = await api.get<{
            role: Role;
            permissions: Permission[];
            assigned_permission_ids: number[];
          }>(`/api/roles/${encodeURIComponent(roleId)}/permissions`);
          if (!active) return;
          setRole(data.role);
          setPermissions(data.permissions ?? []);
          setSelectedIds(data.assigned_permission_ids ?? []);
          setError("");
          setSuccess("");
        } else {
          const { data } = await api.get<{ roles: Role[] }>("/api/roles");
          if (!active) return;
          setRoles(data.roles ?? []);
          setError("");
          setSuccess("");
        }
      } catch (caughtError: unknown) {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de charger les rôles et leurs permissions.")
            : t("Impossible de charger les rôles et leurs permissions."),
        );
      } finally {
        if (active) setLoadedRequestKey(requestKey);
      }
    };

    void fetchData();

    return () => {
      active = false;
    };
  }, [roleId, requestKey]);

  const groupedPermissions = useMemo(() => {
    return permissions.reduce<Record<string, Permission[]>>((groups, permission) => {
      const group = permission.nom.includes(".")
        ? permission.nom.split(".")[0]
        : "autres";
      (groups[group] ??= []).push(permission);
      return groups;
    }, {});
  }, [permissions]);

  const togglePermission = (permissionId: number) => {
    setSelectedIds((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId],
    );
    setSuccess("");
  };

  const save = async () => {
    if (!roleId) return;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.put(
        `/api/roles/${encodeURIComponent(roleId)}/permissions`,
        { permission_ids: selectedIds },
      );
      setSuccess(
        response.data.message || t("Permissions enregistrées avec succès."),
      );
    } catch (caughtError: unknown) {
      if (
        axios.isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(
          caughtError,
        )
      ) {
        const validationMessage = Object.values(
          caughtError.response?.data?.errors ?? {},
        )
          .flat()
          .join(" ");
        setError(
          validationMessage ||
            caughtError.response?.data?.message ||
            t("Impossible d’enregistrer les permissions."),
        );
      } else {
        setError(t("Impossible d’enregistrer les permissions."));
      }
    } finally {
      setSaving(false);
    }
  };

  const close = () => navigate("/permissions");
  const title = role
    ? `Permissions — ${role.nom}`
    : "Gérer les permissions des rôles";

  return (
    <Modal open title={title} className="user-modal-panel" onClose={close}>
      <div className="user-modal-content">
        {loading ? (
          <p className="user-modal-status" role="status">
            
            {t("Chargement…")}
          </p>
        ) : error ? (
          <div className="user-modal-alert is-error" role="alert">{error}</div>
        ) : !roleId ? (
          <>
            <p className="user-modal-description">
              
              {t("Choisissez un rôle pour consulter et modifier ses droits.")}
            </p>
            {roles.length === 0 ? (
              <p className="user-modal-empty">{t("Aucun rôle disponible.")}</p>
            ) : (
              <div className="permission-role-list">
                {roles.map((item) => (
                  <article className="permission-role-card" key={item.id}>
                    <div>
                      <h3>{item.nom}</h3>
                      <p>{item.description || t("Aucune description.")}</p>
                      <span>
                        {item.permissions_count ?? 0}  {t("permission(s) ·")}{" "}
                        {item.is_active ? t("Actif") : t("Inactif")}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="user-modal-button is-primary"
                      onClick={() => navigate(`/permissions/roles/${item.id}`)}
                    >
                      
                      {t("Gérer")}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : role ? (
          <>
            <p className="user-modal-description">
              {role.description || t("Aucune description pour ce rôle.")}{" "}
              <span className="permission-role-state">
                {role.is_active ? t("Rôle actif") : t("Rôle inactif")}
              </span>
            </p>
            {role.nom === "administrateur" && (
              <p className="permission-modal-note">
                
                {t("Les permissions système de l’administrateur ne peuvent pas être retirées.")}
              </p>
            )}

            {error && <div className="user-modal-alert is-error" role="alert">{error}</div>}
            {success && <div className="user-modal-alert is-success" role="status">{success}</div>}

            <p className="permission-manager-count">
              {selectedIds.length}  {t("permission(s) sélectionnée(s)")}
            </p>

            <div className="permission-groups">
              {Object.entries(groupedPermissions).map(([group, entries]) => (
                <section className="permission-group-card" key={group}>
                  <h3>{groupNames[group] ?? group}</h3>
                  <div className="permission-group-list">
                    {entries.map((permission) => (
                      <label className="permission-choice" key={permission.id}>
                        <input
                          checked={selectedIds.includes(permission.id)}
                          onChange={() => togglePermission(permission.id)}
                          disabled={
                            role.nom === "administrateur" &&
                            ["permissions.view", "permissions.manage"].includes(
                              permission.nom,
                            )
                          }
                          type="checkbox"
                        />
                        <span>
                          <strong>{permission.nom}</strong>
                          {permission.description && <small>{permission.description}</small>}
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="user-modal-actions">
              <button
                type="button"
                className="user-modal-button is-secondary"
                disabled={saving}
                onClick={() => navigate("/permissions/roles")}
              >
                
                {t("Tous les rôles")}
              </button>
              <button
                type="button"
                className="user-modal-button is-primary"
                disabled={saving}
                onClick={() => void save()}
              >
                {saving ? t("Enregistrement…") : t("Enregistrer les droits")}
              </button>
            </div>
          </>
        ) : (
          <div className="user-modal-alert is-error" role="alert">
            {error || t("Ce rôle est introuvable.")}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default PermissionRoleManager;
