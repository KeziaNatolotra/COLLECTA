import { useEffect, useState, type FormEvent } from "react";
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
}

type ValidationErrors = Record<string, string[]>;

function RoleEdit() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const requestKey = id ?? "";
  const [loadedRoleId, setLoadedRoleId] = useState<string | null>(null);
  const loading = loadedRoleId !== requestKey;
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;

    api
      .get<{ role: Role }>(`/api/roles/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        setNom(data.role.nom);
        setDescription(data.role.description ?? "");
        setIsActive(data.role.is_active);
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
        if (active) setLoadedRoleId(requestKey);
      });

    return () => {
      active = false;
    };
  }, [id, requestKey]);

  const close = () => navigate(id ? `/roles/${id}` : "/roles");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setSaving(true);
    setErrors({});
    setError("");
    try {
      await api.put(`/api/roles/${encodeURIComponent(id)}`, {
        nom: nom.trim(),
        description: description.trim() || null,
        is_active: isActive,
      });
      navigate(`/roles/${id}`);
    } catch (caughtError: unknown) {
      if (axios.isAxiosError<{ errors?: ValidationErrors; message?: string }>(caughtError)) {
        const validationErrors = caughtError.response?.data?.errors ?? {};
        setErrors(validationErrors);
        setError(
          Object.keys(validationErrors).length === 0
            ? caughtError.response?.data?.message ?? t("Impossible de modifier le rôle.")
            : "",
        );
      } else {
        setError(t("Impossible de modifier le rôle."));
      }
    } finally {
      setSaving(false);
    }
  };

  const fieldError = (field: string) =>
    errors[field]?.[0] ? (
      <span className="user-modal-field-error" role="alert">
        {errors[field][0]}
      </span>
    ) : null;

  return (
    <Modal
      open
      title={t("Modifier le rôle")}
      className="user-modal-panel"
      onClose={close}
    >
      <div className="user-modal-content">
        {loading ? (
          <p className="user-modal-status" role="status">{t("Chargement du rôle…")}</p>
        ) : error && !nom ? (
          <div className="user-modal-alert is-error" role="alert">{error}</div>
        ) : (
          <>
            <p className="user-modal-description">
              
              {t("Modifiez les informations générales du rôle.")}
            </p>
            {error && <div className="user-modal-alert is-error" role="alert">{error}</div>}

            <form className="user-modal-form" onSubmit={(event) => void handleSubmit(event)}>
              <div className="user-modal-grid">
                <label className="user-modal-field user-modal-field-full">
                  <span>{t("Nom du rôle")} <b>*</b></span>
                  <input
                    autoFocus
                    maxLength={255}
                    onChange={(event) => setNom(event.target.value)}
                    required
                    value={nom}
                  />
                  {fieldError("nom")}
                </label>

                <label className="user-modal-field user-modal-field-full">
                  <span>{t("Description")}</span>
                  <textarea
                    className="role-modal-textarea"
                    onChange={(event) => setDescription(event.target.value)}
                    rows={3}
                    value={description}
                  />
                  {fieldError("description")}
                </label>

                <label className="user-modal-field">
                  <span>{t("Statut")}</span>
                  <select
                    value={isActive ? "1" : "0"}
                    onChange={(event) => setIsActive(event.target.value === "1")}
                  >
                    <option value="1">{t("Actif")}</option>
                    <option value="0">{t("Inactif")}</option>
                  </select>
                  {fieldError("is_active")}
                </label>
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
                  {saving ? t("Enregistrement…") : t("Enregistrer")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}

export default RoleEdit;
