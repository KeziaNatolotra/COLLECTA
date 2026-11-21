import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface User {
  id: number;
  nom: string;
  prenom: string;
  role: string;
}

interface Permission {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
}

function UserPermissions() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");
        const [userResponse, permissionResponse] = await Promise.all([
          api.get(`/api/users/${id}`),
          api.get(`/api/users/${id}/permissions`),
        ]);
        if (!active) return;
        setUser(userResponse.data.user);
        setPermissions(permissionResponse.data.permissions || []);
      } catch (requestError: any) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              t("Impossible de récupérer les permissions."),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchData();
    return () => {
      active = false;
    };
  }, [id]);

  const roles: Record<string, string> = {
    administrateur: "Administrateur",
    "responsable_financière": "Responsable financière",
    responsable_commune: "Responsable commune",
    agent_collecteur: "Agent collecteur",
    contribuables: "Contribuable",
  };
  const roleLabel = user ? roles[user.role] ?? user.role : "";

  return (
    <Modal
      open
      title={t("Permissions de l’utilisateur")}
      className="user-modal-panel"
      onClose={() => navigate("/users")}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">
          {user ? `${user.prenom} ${user.nom} — ${roleLabel}` : t("Permissions attribuées au compte.")}
        </p>

        {loading ? (
          <p className="user-modal-status" role="status">{t("Chargement des permissions…")}</p>
        ) : error ? (
          <div className="user-modal-alert is-error" role="alert">{error}</div>
        ) : (
          <>
            <section className="user-modal-note">
              <h3>{t("Rôle actuel")}</h3>
              <p><strong>{roleLabel}</strong></p>
              <p>{t("Les permissions affichées correspondent à celles attribuées à ce rôle.")}</p>
            </section>

            <section className="user-modal-permissions">
              <div className="user-modal-section-heading">
                <h3>{t("Permissions")}</h3>
                <span>{permissions.length}  {t("disponible(s)")}</span>
              </div>

              {permissions.length === 0 ? (
                <p className="user-modal-empty">{t("Aucune permission attribuée à ce rôle.")}</p>
              ) : (
                <ul>
                  {permissions.map((permission) => (
                    <li key={permission.id}>
                      <div>
                        <strong>{permission.nom}</strong>
                        {permission.description && <p>{permission.description}</p>}
                      </div>
                      <span className={`user-modal-status-badge ${permission.is_active ? "is-active" : "is-inactive"}`}>
                        {permission.is_active ? "Active" : "Inactive"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <div className="user-modal-actions">
          <button
            type="button"
            className="user-modal-button is-secondary"
            onClick={() => navigate(id ? `/users/${id}` : "/users")}
          >
            
            {t("Retour au détail")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default UserPermissions;
