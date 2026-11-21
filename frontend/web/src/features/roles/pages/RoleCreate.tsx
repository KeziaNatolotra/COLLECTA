import { useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

type ValidationErrors = Record<string, string[]>;

function RoleCreate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [error, setError] = useState("");

  const close = () => navigate("/roles");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");

    try {
      await api.post("/api/roles", {
        nom: nom.trim(),
        description: description.trim() || null,
        is_active: isActive,
      });
      navigate("/roles");
    } catch (caughtError: unknown) {
      if (axios.isAxiosError<{ errors?: ValidationErrors; message?: string }>(caughtError)) {
        const validationErrors = caughtError.response?.data?.errors ?? {};
        setErrors(validationErrors);
        setError(
          Object.keys(validationErrors).length === 0
            ? caughtError.response?.data?.message ?? t("Impossible de créer le rôle.")
            : "",
        );
      } else {
        setError(t("Impossible de créer le rôle."));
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
      title={t("Ajouter un rôle")}
      className="user-modal-panel"
      onClose={close}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">
          
          {t("Créez un nouveau rôle pour la plateforme.")}
        </p>

        {error && <div className="user-modal-alert is-error" role="alert">{error}</div>}

        <form className="user-modal-form" onSubmit={(event) => void handleSubmit(event)}>
          <div className="user-modal-grid">
            <label className="user-modal-field user-modal-field-full">
              <span>{t("Nom du rôle")} <b>*</b></span>
              <input
                autoFocus
                autoComplete="off"
                maxLength={255}
                onChange={(event) => setNom(event.target.value)}
                placeholder={t("Ex. : responsable_commune")}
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
                placeholder={t("Description du rôle")}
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
              {saving ? t("Création…") : t("Créer le rôle")}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default RoleCreate;
