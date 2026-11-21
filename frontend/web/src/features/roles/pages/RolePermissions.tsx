import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Permission {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
}

interface Role {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
}

function RolePermissions() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();

  const [role, setRole] = useState<Role | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // Charger les permissions
  // ==========================================
  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/api/roles/${id}/permissions`);

        setRole(response.data.role);
        setPermissions(response.data.permissions || []);
        setSelectedPermissions(response.data.assigned_permission_ids || []);
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
            t("Impossible de récupérer les permissions.")
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, [id]);

  // ==========================================
  // Regrouper les permissions
  // ==========================================
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, Permission[]> = {};

    permissions.forEach((permission) => {
      const prefix = permission.nom.includes(".")
        ? permission.nom.split(".")[0]
        : "autres";

      if (!groups[prefix]) {
        groups[prefix] = [];
      }

      groups[prefix].push(permission);
    });

    return groups;
  }, [permissions]);

  // ==========================================
  // Nom affiché du groupe
  // ==========================================
  const formatGroupName = (group: string) => {
    const names: Record<string, string> = {
      users: "Utilisateurs",
      roles: "Rôles",
      permissions: "Permissions",
      contribuables: "contribuables",
      qr: "QR Code",
      taxes: "Taxes",
      periodicites: "Périodicités",
      affectations: "Affectations",
      obligations: "Obligations",
      paiements: "Paiements",
      transactions: "Transactions",
      recus: "Reçus",
      agents: "Agents",
      zones: "Zones",
      fokontany: "Fokontany",
      marches: "Marchés",
      controles: "Contrôles",
      rapports: "Rapports",
      audit: "Audit",
      notifications: "Notifications",
      profile: "Profil",
      offline: "Hors connexion",
      history: "Historique",
      autres: "Autres",
    };

    return names[group] || group;
  };

  // ==========================================
  // Nom affiché d'une permission
  // ==========================================
  const formatPermissionName = (permission: string) => {
    const action = permission.includes(".")
      ? permission.split(".")[1]
      : permission;

    const names: Record<string, string> = {
      create: "Créer",
      view: "Consulter",
      edit: "Modifier",
      delete: "Supprimer",
      deactivate: "Activer / désactiver",
      manage: "Gérer",
      scan: "Scanner",
      generate: "Générer",
      verify: "Vérifier",
      assign: "Affecter",
      control: "Contrôler",
      collect: "Collecter",
      pay: "Payer",
      sync: "Synchroniser",
      read: "Lire",
      update: "Modifier",
    };

    return names[action] || action;
  };

  // ==========================================
  // Sélection / désélection
  // ==========================================
  const togglePermission = (permissionId: number) => {
    setSelectedPermissions((current) => {
      if (current.includes(permissionId)) {
        return current.filter((id) => id !== permissionId);
      }
      return [...current, permissionId];
    });
  };

  // ==========================================
  // Tout sélectionner dans un groupe
  // ==========================================
  const toggleGroup = (groupPermissions: Permission[]) => {
    const groupIds = groupPermissions.map((permission) => permission.id);
    const allSelected = groupIds.every((id) =>
      selectedPermissions.includes(id)
    );

    if (allSelected) {
      setSelectedPermissions((current) =>
        current.filter((id) => !groupIds.includes(id))
      );
    } else {
      setSelectedPermissions((current) => [
        ...new Set([...current, ...groupIds]),
      ]);
    }
  };

  // ==========================================
  // Tout sélectionner / désélectionner
  // ==========================================
  const selectAll = () => {
    setSelectedPermissions(permissions.map((permission) => permission.id));
  };

  const deselectAll = () => {
    setSelectedPermissions([]);
  };

  // ==========================================
  // Enregistrer
  // ==========================================
  const handleSubmit = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put(`/api/roles/${id}/permissions`, {
        permission_ids: selectedPermissions,
      });

      setSuccess(
        response.data.message || t("Permissions enregistrées avec succès.")
      );
    } catch (err: any) {
      if (err.response?.data?.errors) {
        const errors = err.response.data.errors;
        const messages = Object.values(errors).flat().join(" ");
        setError(messages);
      } else {
        setError(
          err.response?.data?.message ||
            t("Impossible d'enregistrer les permissions.")
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <style>{`
        :root {
          --primary: #1e40af;
          --primary-dark: #1e3a8a;
          --primary-light: #3b82f6;
          --bg: #f1f5f9;
          --card: #ffffff;
          --text: #0f172a;
          --text-muted: #64748b;
          --border: #e2e8f0;
          --danger: #b91c1c;
          --success: #15803d;
          --radius: 14px;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .role-permissions-page {
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          font-size: 15px;
          line-height: 1.5;
        }

        /* ========== BARRE DE RETOUR ========== */
        .top-bar {
          background: white;
          border-bottom: 1px solid var(--border);
          padding: 14px 28px;
          display: flex;
          align-items: center;
          gap: 16px;
          position: sticky;
          top: 0;
          z-index: 50;
        }

        .back-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 10px;
          border: 1.5px solid var(--border);
          background: white;
          color: var(--text);
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .back-btn:hover {
          border-color: var(--primary);
          background: #eff6ff;
          color: var(--primary);
        }

        .top-bar-title {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-muted);
        }

        /* ========== CONTENU ========== */
        .content {
          max-width: 960px;
          margin: 0 auto;
          padding: 28px 24px 48px;
        }

        .page-header {
          margin-bottom: 24px;
        }

        .page-header h1 {
          font-size: 26px;
          font-weight: 700;
          letter-spacing: -0.4px;
          margin-bottom: 4px;
        }

        .page-header p {
          font-size: 15px;
          color: var(--text-muted);
        }

        /* Alertes */
        .alert {
          padding: 14px 18px;
          border-radius: 12px;
          margin-bottom: 20px;
          font-size: 14px;
          font-weight: 500;
        }

        .alert.error {
          background: #fef2f2;
          color: var(--danger);
          border: 1px solid #fecaca;
        }

        .alert.success {
          background: #dcfce7;
          color: var(--success);
          border: 1px solid #bbf7d0;
        }

        /* Toolbar */
        .toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 24px;
          padding: 16px 20px;
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          flex-wrap: wrap;
        }

        .toolbar-count {
          font-size: 14px;
          color: var(--text-muted);
        }

        .toolbar-count strong {
          color: var(--primary);
          font-weight: 700;
        }

        .toolbar-actions {
          display: flex;
          gap: 10px;
        }

        /* Groupes */
        .permission-group {
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          margin-bottom: 20px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        }

        .permission-group-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          background: #f8fafc;
          border-bottom: 1px solid var(--border);
          gap: 12px;
          flex-wrap: wrap;
        }

        .permission-group-header h3 {
          font-size: 15px;
          font-weight: 700;
          color: var(--text);
        }

        .permission-group-header span {
          font-size: 13px;
          color: var(--text-muted);
          margin-left: 8px;
        }

        .permissions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 12px;
          padding: 16px 20px 20px;
        }

        .permission-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px;
          background: #f8fafc;
          border: 1.5px solid var(--border);
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .permission-card:hover {
          border-color: #bfdbfe;
          background: #eff6ff;
        }

        .permission-card:has(input:checked) {
          border-color: var(--primary);
          background: #eff6ff;
        }

        .permission-card input[type="checkbox"] {
          width: 18px;
          height: 18px;
          margin-top: 2px;
          accent-color: var(--primary);
          cursor: pointer;
          flex-shrink: 0;
        }

        .permission-content {
          flex: 1;
          min-width: 0;
        }

        .permission-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text);
          margin-bottom: 2px;
        }

        .permission-code {
          font-size: 12px;
          color: var(--text-muted);
          font-family: ui-monospace, monospace;
        }

        .permission-desc {
          font-size: 13px;
          color: var(--text-muted);
          margin-top: 6px;
          line-height: 1.4;
        }

        /* Actions finales */
        .form-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 8px;
          padding-top: 24px;
        }

        .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 44px;
          padding: 0 20px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 2px solid transparent;
        }

        .btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .btn-outline {
          background: white;
          border-color: var(--border);
          color: var(--text);
        }

        .btn-outline:hover:not(:disabled) {
          border-color: var(--primary);
          background: #eff6ff;
          color: var(--primary);
        }

        .btn-primary {
          background: var(--primary);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background: var(--primary-dark);
        }

        .btn-sm {
          height: 36px;
          padding: 0 14px;
          font-size: 13px;
          border-radius: 10px;
        }

        .loading {
          text-align: center;
          padding: 80px 20px;
          color: var(--text-muted);
          font-size: 15px;
        }

        @media (max-width: 640px) {
          .content {
            padding: 20px 16px 40px;
          }

          .top-bar {
            padding: 12px 16px;
          }

          .toolbar {
            flex-direction: column;
            align-items: flex-start;
          }

          .form-actions {
            flex-direction: column-reverse;
          }

          .btn {
            width: 100%;
          }
        }
      `}</style>

      <div className="role-permissions-page">
        {/* ========== BARRE DE RETOUR ========== */}
        <div className="top-bar">
          <button
            type="button"
            className="back-btn"
            onClick={() => navigate(`/roles/${id}`)}
          >
            
            {t("← Retour")}
          </button>
          <span className="top-bar-title">
            {t("Permissions")} {role ? `– ${role.nom}` : ""}
          </span>
        </div>

        {/* ========== CONTENU ========== */}
        <div className="content">
          {loading ? (
            <div className="loading">{t("Chargement des permissions...")}</div>
          ) : (
            <>
              <div className="page-header">
                <h1>{t("Permissions du rôle")}</h1>
                <p>{role?.nom || t("Rôle")}</p>
              </div>

              {/* Messages */}
              {error && <div className="alert error">{error}</div>}
              {success && <div className="alert success">{success}</div>}

              {/* Toolbar */}
              <div className="toolbar">
                <div className="toolbar-count">
                  <strong>{selectedPermissions.length}</strong>  {t("permission(s) sélectionnée(s)")}
                </div>

                <div className="toolbar-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={selectAll}
                  >
                    
                    {t("Tout sélectionner")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={deselectAll}
                  >
                    
                    {t("Tout désélectionner")}
                  </button>
                </div>
              </div>

              {/* Groupes de permissions */}
              {Object.entries(groupedPermissions).map(
                ([group, groupPermissions]) => {
                  const groupIds = groupPermissions.map((p) => p.id);
                  const allSelected =
                    groupIds.length > 0 &&
                    groupIds.every((pid) =>
                      selectedPermissions.includes(pid)
                    );

                  return (
                    <div key={group} className="permission-group">
                      <div className="permission-group-header">
                        <div>
                          <h3>
                            {formatGroupName(group)}
                            <span>
                              {groupPermissions.length}  {t("permission(s)")}
                            </span>
                          </h3>
                        </div>

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => toggleGroup(groupPermissions)}
                        >
                          {allSelected
                            ? t("Tout désélectionner")
                            : t("Tout sélectionner")}
                        </button>
                      </div>

                      <div className="permissions-grid">
                        {groupPermissions.map((permission) => (
                          <label
                            key={permission.id}
                            className="permission-card"
                          >
                            <input
                              type="checkbox"
                              checked={selectedPermissions.includes(
                                permission.id
                              )}
                              onChange={() =>
                                togglePermission(permission.id)
                              }
                            />

                            <div className="permission-content">
                              <div className="permission-title">
                                {formatPermissionName(permission.nom)}
                              </div>
                              <div className="permission-code">
                                {permission.nom}
                              </div>
                              {permission.description && (
                                <div className="permission-desc">
                                  {permission.description}
                                </div>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}

              {/* Actions finales */}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => navigate(`/roles/${id}`)}
                >
                  
                  {t("Annuler")}
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubmit}
                  disabled={saving}
                >
                  {saving
                    ? t("Enregistrement...")
                    : t("Enregistrer les permissions")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default RolePermissions;