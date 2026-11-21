import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Permission {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
}

type FormErrors = Record<string, string[]>;
type ModalMode = "create" | "detail" | "edit";

interface PermissionContext {
  permissions?: string[];
  user?: { role?: string };
}

export default function PermissionDetail() {
  const { t } = useLanguage();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const context = useOutletContext<PermissionContext>();
  const canManage =
    context.user?.role === "administrateur" &&
    (context.permissions?.includes("permissions.manage") ?? false);
  const mode: ModalMode = location.pathname.endsWith("/create")
    ? "create"
    : location.pathname.endsWith("/edit")
      ? "edit"
      : "detail";

  const [permission, setPermission] = useState<Permission | null>(null);
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const requestKey = `${mode}:${id ?? ""}`;
  const [loadedRequestKey, setLoadedRequestKey] = useState(
    mode === "create" ? requestKey : null,
  );
  const loading = loadedRequestKey !== requestKey;
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (mode === "create" || !id) return;

    let active = true;

    api
      .get<{ permission: Permission }>(`/api/permissions/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        setPermission(data.permission);
        setNom(data.permission.nom);
        setDescription(data.permission.description ?? "");
        setIsActive(data.permission.is_active);
        setMessage("");
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setMessage(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de charger cette permission.")
            : t("Impossible de charger cette permission."),
        );
      })
      .finally(() => {
        if (active) setLoadedRequestKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [id, mode, requestKey]);

  const close = () => navigate("/permissions");
  const title =
    mode === "create"
      ? "Ajouter une permission"
      : mode === "edit"
        ? "Modifier une permission"
        : "Détail de la permission";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage("");

    try {
      if (mode === "create") {
        await api.post("/api/permissions", {
          nom,
          description: description || null,
          is_active: isActive,
        });
      } else if (id) {
        await api.put(`/api/permissions/${encodeURIComponent(id)}`, {
          description: description || null,
          is_active: isActive,
        });
      }

      navigate("/permissions");
    } catch (caughtError: unknown) {
      if (
        axios.isAxiosError<{ message?: string; errors?: FormErrors }>(
          caughtError,
        )
      ) {
        const validationErrors = caughtError.response?.data?.errors ?? {};
        setErrors(validationErrors);
        setMessage(
          Object.keys(validationErrors).length === 0
            ? caughtError.response?.data?.message ??
                t("Impossible d’enregistrer la permission.")
            : "",
        );
      } else {
        setMessage(t("Impossible d’enregistrer la permission."));
      }
    } finally {
      setSaving(false);
    }
  };

  const renderError = (field: string) =>
    errors[field]?.[0] ? (
      <span className="user-modal-field-error" role="alert">
        {errors[field][0]}
      </span>
    ) : null;

  const clearFieldError = (field: string) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setMessage("");
  };

  return (
    <Modal
      open
      title={title}
      className="user-modal-panel"
      onClose={close}
    >
      <div className="user-modal-content">
        {loading ? (
          <p className="user-modal-status" role="status">
            
            {t("Chargement de la permission…")}
          </p>
        ) : message && mode !== "create" ? (
          <div className="user-modal-alert is-error" role="alert">
            {message}
          </div>
        ) : mode !== "detail" && !canManage ? (
          <div className="user-modal-alert is-error" role="alert">
            
            {t("La gestion des permissions est réservée aux administrateurs.")}
          </div>
        ) : mode === "detail" && permission ? (
          <>
            <p className="user-modal-description">
              
              {t("Détails et statut de cette permission.")}
            </p>
            <dl className="user-modal-info-grid">
              <div>
                <dt>{t("Code technique")}</dt>
                <dd><code>{permission.nom}</code></dd>
              </div>
              <div>
                <dt>{t("Statut")}</dt>
                <dd>
                  <span
                    className={`user-modal-status-badge ${
                      permission.is_active ? "is-active" : "is-inactive"
                    }`}
                  >
                    {permission.is_active ? "Active" : "Inactive"}
                  </span>
                </dd>
              </div>
              <div className="user-modal-field-full">
                <dt>{t("Description")}</dt>
                <dd>{permission.description || t("Aucune description.")}</dd>
              </div>
            </dl>
            <div className="user-modal-actions">
              <button
                type="button"
                className="user-modal-button is-secondary"
                onClick={close}
              >
                
                {t("Fermer")}
              </button>
              {canManage && (
                <button
                  type="button"
                  className="user-modal-button is-primary"
                  onClick={() => navigate(`/permissions/${permission.id}/edit`)}
                >
                  
                  {t("Modifier")}
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="user-modal-description">
              {mode === "create"
                ? t("Définissez un code technique unique et sa description.")
                : t("Le code technique est immuable afin de préserver les règles d’accès.")}
            </p>

            {message && (
              <div className="user-modal-alert is-error" role="alert">
                {message}
              </div>
            )}

            <form className="user-modal-form" onSubmit={(event) => void submit(event)}>
              <div className="user-modal-grid">
                <label className="user-modal-field user-modal-field-full">
                  <span>{t("Code de permission")} <b>*</b></span>
                  <input
                    autoFocus={mode === "create"}
                    aria-describedby="permission-code-help"
                    autoComplete="off"
                    disabled={mode === "edit"}
                    maxLength={255}
                    onChange={(event) => {
                      setNom(event.target.value);
                      clearFieldError("nom");
                    }}
                    pattern="[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+"
                    placeholder={t("Ex. : taxes.view")}
                    required
                    value={nom}
                  />
                  <small id="permission-code-help">
                    {t("Format attendu : domaine.action (lettres minuscules, chiffres et _).")}
                  </small>
                  {renderError("nom")}
                </label>

                <label className="user-modal-field user-modal-field-full">
                  <span>{t("Description")}</span>
                  <textarea
                    className="permission-modal-textarea"
                    maxLength={10000}
                    onChange={(event) => {
                      setDescription(event.target.value);
                      clearFieldError("description");
                    }}
                    placeholder={t("Expliquez l’accès accordé par cette permission")}
                    rows={3}
                    value={description}
                  />
                  {renderError("description")}
                </label>

                <label className="user-modal-checkbox user-modal-field-full">
                  <input
                    checked={isActive}
                    disabled={
                      permission?.nom === "permissions.manage" ||
                      permission?.nom === "permissions.view"
                    }
                    onChange={(event) => {
                      setIsActive(event.target.checked);
                      clearFieldError("is_active");
                    }}
                    type="checkbox"
                  />
                  <span>{t("Permission active")}</span>
                </label>
                {(permission?.nom === "permissions.manage" ||
                  permission?.nom === "permissions.view") && (
                  <p className="permission-modal-note user-modal-field-full">
                    
                    {t("Cette permission système ne peut pas être désactivée.")}
                  </p>
                )}
              </div>

              <div className="user-modal-actions">
                <button
                  type="button"
                  className="user-modal-button is-secondary"
                  disabled={saving}
                  onClick={close}
                >
                  
                  {t("Annuler")}
                </button>
                <button
                  type="submit"
                  className="user-modal-button is-primary"
                  disabled={saving}
                >
                  {saving
                    ? t("Enregistrement…")
                    : mode === "create"
                      ? t("Créer la permission")
                      : t("Enregistrer")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}
