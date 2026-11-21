import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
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
  permissions: Permission[];
}

function RoleDetail() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role | null>(null);
  const [loadedRoleId, setLoadedRoleId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const loading = loadedRoleId !== (id ?? "");

  useEffect(() => {
    if (!id) return;
    let active = true;

    api
      .get<{ role: Role }>(`/api/roles/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        setRole(data.role);
        setError("");
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de récupérer le rôle.")
            : t("Impossible de récupérer le rôle."),
        );
      })
      .finally(() => {
        if (active) setLoadedRoleId(id);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const close = () => navigate("/roles");

  return (
    <Modal
      open
      title={t("Détail du rôle")}
      className="user-modal-panel role-detail-modal"
      onClose={close}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">
          
          {t("Informations et permissions associées à ce rôle.")}
        </p>

        {loading ? (
          <p className="user-modal-status" role="status">{t("Chargement du rôle…")}</p>
        ) : error ? (
          <div className="user-modal-alert is-error" role="alert">{error}</div>
        ) : !role ? (
          <div className="user-modal-alert is-error" role="alert">
            
            {t("Rôle introuvable.")}
          </div>
        ) : (
          <>
            <dl className="user-modal-info-grid">
              <div>
                <dt>{t("Nom")}</dt>
                <dd>{role.nom}</dd>
              </div>
              <div className="user-modal-field-full">
                <dt>{t("Description")}</dt>
                <dd>{role.description || t("Aucune description.")}</dd>
              </div>
              <div>
                <dt>{t("Statut")}</dt>
                <dd>
                  <span
                    className={`user-modal-status-badge ${
                      role.is_active ? "is-active" : "is-inactive"
                    }`}
                  >
                    {role.is_active ? t("Actif") : t("Inactif")}
                  </span>
                </dd>
              </div>
            </dl>

            <section className="role-detail-permissions">
              <div className="user-modal-section-heading">
                <h3>{t("Permissions associées")}</h3>
                <span>{role.permissions?.length ?? 0}</span>
              </div>

              {!role.permissions?.length ? (
                <p className="user-modal-empty">
                  
                  {t("Aucune permission associée à ce rôle.")}
                </p>
              ) : (
                <ul>
                  {role.permissions.map((permission) => (
                    <li key={permission.id}>
                      <div>
                        <strong>{permission.nom}</strong>
                        {permission.description && <p>{permission.description}</p>}
                      </div>
                      <span
                        className={`user-modal-status-badge ${
                          permission.is_active ? "is-active" : "is-inactive"
                        }`}
                      >
                        {permission.is_active ? "Active" : "Inactive"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="user-modal-actions">
              <button
                type="button"
                className="user-modal-button is-secondary"
                onClick={close}
              >
                
                {t("Fermer")}
              </button>
              <button
                type="button"
                className="user-modal-button is-primary"
                onClick={() => navigate(`/roles/${role.id}/edit`)}
              >
                
                {t("Modifier le rôle")}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

export default RoleDetail;
