import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  is_active: boolean;
}

function UserEdit() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [role, setRole] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get(`/api/users/${id}`);
        const user: User = response.data.user;
        if (!active) return;
        setNom(user.nom);
        setPrenom(user.prenom);
        setEmail(user.email);
        setRole(user.role);
        setIsActive(user.is_active);
      } catch (requestError: any) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              t("Impossible de récupérer l'utilisateur."),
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password && password !== passwordConfirmation) {
      setError(t("Les mots de passe ne correspondent pas."));
      return;
    }

    setSaving(true);
    try {
      const data: Record<string, string | boolean> = {
        nom,
        prenom,
        email,
        role,
        is_active: isActive,
      };
      if (password) {
        data.password = password;
        data.password_confirmation = passwordConfirmation;
      }

      const response = await api.put(`/api/users/${id}`, data);
      setSuccess(response.data.message || t("Utilisateur modifié avec succès."));
      window.setTimeout(() => navigate("/users"), 800);
    } catch (requestError: any) {
      if (requestError.response?.data?.errors) {
        setError(
          Object.values(requestError.response.data.errors).flat().join(" "),
        );
      } else {
        setError(
          requestError.response?.data?.message ||
            t("Une erreur est survenue lors de la modification."),
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={t("Modifier l’utilisateur")}
      className="user-modal-panel"
      onClose={() => navigate("/users")}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">
          
          {t("Modifiez les informations du compte utilisateur.")}
        </p>

        {loading ? (
          <p className="user-modal-status" role="status">
            
            {t("Chargement des informations…")}
          </p>
        ) : (
          <>
            {error && <div className="user-modal-alert is-error" role="alert">{error}</div>}
            {success && <div className="user-modal-alert is-success" role="status">{success}</div>}

            <form className="user-modal-form" onSubmit={handleSubmit}>
              <div className="user-modal-grid">
                <label className="user-modal-field">
                  <span>{t("Nom")} <b>*</b></span>
                  <input value={nom} onChange={(event) => setNom(event.target.value)} required />
                </label>

                <label className="user-modal-field">
                  <span>{t("Prénom")} <b>*</b></span>
                  <input value={prenom} onChange={(event) => setPrenom(event.target.value)} required />
                </label>

                <label className="user-modal-field user-modal-field-full">
                  <span>{t("Adresse e-mail")} <b>*</b></span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </label>

                <label className="user-modal-field">
                  <span>{t("Nouveau mot de passe")}</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={t("Laisser vide pour conserver l’actuel")}
                  />
                </label>

                <label className="user-modal-field">
                  <span>{t("Confirmer le mot de passe")}</span>
                  <input
                    type="password"
                    value={passwordConfirmation}
                    onChange={(event) => setPasswordConfirmation(event.target.value)}
                    placeholder={t("Retapez le mot de passe")}
                  />
                </label>

                <label className="user-modal-field">
                  <span>{t("Rôle")} <b>*</b></span>
                  <select value={role} onChange={(event) => setRole(event.target.value)} required>
                    <option value="administrateur">{t("Administrateur")}</option>
                    <option value="responsable_financière">{t("Responsable financière")}</option>
                    <option value="responsable_commune">{t("Responsable commune")}</option>
                    <option value="agent_collecteur">{t("Agent collecteur")}</option>
                    <option value="contribuables">{t("Contribuable")}</option>
                  </select>
                </label>

                <label className="user-modal-field">
                  <span>{t("Statut du compte")}</span>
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
                  onClick={() => navigate("/users")}
                  disabled={saving}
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

export default UserEdit;
