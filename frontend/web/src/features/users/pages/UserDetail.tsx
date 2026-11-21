import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  reference: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
  contribuable?: { reference: string | null } | null;
}

function UserDetail() {
  const { t, language } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get(`/api/users/${id}`);
        if (active) setUser(response.data.user);
      } catch (requestError: any) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              t("Impossible de récupérer les informations de l'utilisateur."),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchUser();
    return () => {
      active = false;
    };
  }, [id]);

  const formatRole = (role: string) => {
    const roles: Record<string, string> = {
      administrateur: "Administrateur",
      "responsable_financière": "Responsable financière",
      responsable_commune: "Responsable commune",
      agent_collecteur: "Agent collecteur",
      contribuables: "Contribuable",
    };
    return roles[role] ?? role;
  };

  const createdAt = user ? new Date(user.created_at) : null;
  const creationDate =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleDateString(localeForLanguage(language))
      : "—";

  return (
    <Modal
      open
      title={t("Détail de l’utilisateur")}
      className="user-modal-panel"
      onClose={() => navigate("/users")}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">{t("Informations du compte utilisateur.")}</p>

        {loading ? (
          <p className="user-modal-status" role="status">{t("Chargement des informations…")}</p>
        ) : error ? (
          <div className="user-modal-alert is-error" role="alert">{error}</div>
        ) : user ? (
          <>
            <div className="user-modal-profile">
              <div className="user-modal-avatar" aria-hidden="true">
                {user.prenom.charAt(0).toUpperCase()}{user.nom.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3>{user.prenom} {user.nom}</h3>
                <p>{user.email}</p>
              </div>
            </div>

            <dl className="user-modal-info-grid">
              <div><dt>{t("Référence")}</dt><dd>{user.reference ?? user.contribuable?.reference ?? "—"}</dd></div>
              <div><dt>{t("Nom")}</dt><dd>{user.nom}</dd></div>
              <div><dt>{t("Prénom")}</dt><dd>{user.prenom}</dd></div>
              <div><dt>{t("Adresse e-mail")}</dt><dd>{user.email}</dd></div>
              <div><dt>{t("Rôle")}</dt><dd>{formatRole(user.role)}</dd></div>
              <div>
                <dt>{t("Statut")}</dt>
                <dd>
                  <span className={`user-modal-status-badge ${user.is_active ? "is-active" : "is-inactive"}`}>
                    {user.is_active ? t("Actif") : t("Inactif")}
                  </span>
                </dd>
              </div>
              <div><dt>{t("Date de création")}</dt><dd>{creationDate}</dd></div>
            </dl>

            <div className="user-modal-actions">
              <button
                type="button"
                className="user-modal-button is-secondary"
                onClick={() => navigate(`/users/${user.id}/permissions`)}
              >
                {t("Permissions")}
              </button>
              <button
                type="button"
                className="user-modal-button is-secondary"
                onClick={() => navigate(`/users/${user.id}/activity`)}
              >
                
                {t("Activité")}
              </button>
              <button
                type="button"
                className="user-modal-button is-primary"
                onClick={() => navigate(`/users/${user.id}/edit`)}
              >
                
                {t("Modifier")}
              </button>
            </div>
          </>
        ) : (
          <div className="user-modal-alert is-error" role="alert">{t("Utilisateur introuvable.")}</div>
        )}
      </div>
    </Modal>
  );
}

export default UserDetail;
