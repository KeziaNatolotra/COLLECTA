import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

function UserCreate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    password: "",
    password_confirmation: "",
    role: "responsable_commune",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = event.target;
    setFormData((current) => ({
      ...current,
      [name]:
        type === "checkbox"
          ? (event.target as HTMLInputElement).checked
          : value,
    }));

    if (errors[name]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage("");

    try {
      await api.post("/api/users", formData);
      setMessage(t("Utilisateur créé avec succès."));
      window.setTimeout(() => navigate("/users"), 800);
    } catch (error: any) {
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors || {});
      } else if (error.response?.status === 403) {
        setMessage(t("Vous n'avez pas l'autorisation de créer un utilisateur."));
      } else {
        setMessage(
          error.response?.data?.message ||
            t("Une erreur est survenue lors de la création."),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (name: string) =>
    errors[name] ? (
      <span className="user-modal-field-error" role="alert">
        {errors[name][0]}
      </span>
    ) : null;

  return (
    <Modal
      open
      title={t("Ajouter un utilisateur")}
      className="user-modal-panel"
      onClose={() => navigate("/users")}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">
          
          {t("Créez un compte et définissez son rôle dans le système.")}
        </p>

        {message && (
          <div
            className={`user-modal-alert ${
              message.includes("succès") ? "is-success" : "is-error"
            }`}
            role="status"
          >
            {message}
          </div>
        )}

        <form className="user-modal-form" onSubmit={handleSubmit}>
          <div className="user-modal-grid">
            <label className="user-modal-field">
              <span>{t("Nom")} <b>*</b></span>
              <input
                autoFocus
                name="nom"
                value={formData.nom}
                onChange={handleChange}
                placeholder={t("Ex : Rakoto")}
                required
              />
              {fieldError("nom")}
            </label>

            <label className="user-modal-field">
              <span>{t("Prénom")} <b>*</b></span>
              <input
                name="prenom"
                value={formData.prenom}
                onChange={handleChange}
                placeholder={t("Ex : Jean")}
                required
              />
              {fieldError("prenom")}
            </label>

            <label className="user-modal-field user-modal-field-full">
              <span>{t("Adresse e-mail")} <b>*</b></span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder={t("Ex : jean@commune.mg")}
                required
              />
              {fieldError("email")}
            </label>

            <label className="user-modal-field user-modal-field-full">
              <span>{t("Rôle")} <b>*</b></span>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <option value="administrateur">{t("Administrateur")}</option>
                <option value="responsable_financière">
                  
                  {t("Responsable financière")}
                </option>
                <option value="responsable_commune">{t("Responsable communal")}</option>
                <option value="agent_collecteur">{t("Agent collecteur")}</option>
              </select>
              {fieldError("role")}
            </label>

            <label className="user-modal-field">
              <span>{t("Mot de passe")} <b>*</b></span>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={t("Minimum 8 caractères")}
                required
              />
              {fieldError("password")}
            </label>

            <label className="user-modal-field">
              <span>{t("Confirmer le mot de passe")} <b>*</b></span>
              <input
                type="password"
                name="password_confirmation"
                value={formData.password_confirmation}
                onChange={handleChange}
                placeholder={t("Retapez le mot de passe")}
                required
              />
              {fieldError("password_confirmation")}
            </label>

            <label className="user-modal-checkbox user-modal-field-full">
              <input
                type="checkbox"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
              />
              <span>{t("Compte actif")}</span>
              {fieldError("is_active")}
            </label>
          </div>

          <div className="user-modal-actions">
            <button
              type="button"
              className="user-modal-button is-secondary"
              onClick={() => navigate("/users")}
              disabled={loading}
            >
              
              {t("Annuler")}
            </button>
            <button
              type="submit"
              className="user-modal-button is-primary"
              disabled={loading}
            >
              {loading ? t("Création en cours...") : t("Créer l’utilisateur")}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default UserCreate;
