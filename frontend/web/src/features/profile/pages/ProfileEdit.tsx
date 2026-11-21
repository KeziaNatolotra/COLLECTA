import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { AtSign, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { notify } from "@/services/alerts";
import { useLanguage } from "@/i18n/LanguageProvider";
import "./ProfileModals.css";

interface ProfileForm {
  nom: string;
  prenom: string;
  email: string;
}

export default function ProfileEdit() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState<ProfileForm>({ nom: "", prenom: "", email: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api.get("/api/profile")
      .then(({ data }) => {
        if (active) {
          setForm({
            nom: data.user.nom ?? "",
            prenom: data.user.prenom ?? "",
            email: data.user.email ?? "",
          });
        }
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setError(
            axios.isAxiosError(caughtError)
              ? caughtError.response?.data?.message ?? t("Impossible de charger le profil.")
              : t("Impossible de charger le profil."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await api.put("/api/profile", form);
      if (response.data?.pending_approval) {
        void notify.info(t("Modification soumise"), response.data.message);
      } else {
        void notify.success(t("Profil mis à jour"));
      }
      navigate("/profile");
    } catch (caughtError: unknown) {
      const message = axios.isAxiosError(caughtError)
        ? caughtError.response?.data?.message ?? t("Impossible d'enregistrer le profil.")
        : t("Impossible d'enregistrer le profil.");

      setError(message);
      notify.error(t("Mise à jour impossible"), message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title="Modifier mon profil"
      className="profile-modal-panel profile-edit-panel"
      onClose={() => navigate("/profile")}
    >
      <div className="profile-edit-content">
        <p className="profile-edit-description">
          {t("Modifiez les informations du compte utilisateur.")}
        </p>

        {loading ? (
          <div className="profile-loading" role="status">
            <span className="profile-spinner" aria-hidden="true" />
            {t("Chargement du profil...")}
          </div>
        ) : (
          <>
            {error && <p className="form-error" role="alert">{error}</p>}

            <form className="profile-edit-form" onSubmit={submit}>
              <label className="profile-edit-field">
                <span>{t("Nom")} <b aria-hidden="true">*</b></span>
                <span className="profile-edit-input-wrap">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    autoComplete="family-name"
                    required
                    value={form.nom}
                    onChange={(event) => setForm({ ...form, nom: event.target.value })}
                  />
                </span>
              </label>

              <label className="profile-edit-field">
                <span>{t("Prénom")}</span>
                <span className="profile-edit-input-wrap">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    autoComplete="given-name"
                    value={form.prenom}
                    onChange={(event) => setForm({ ...form, prenom: event.target.value })}
                  />
                </span>
              </label>

              <label className="profile-edit-field profile-edit-field-full">
                <span>{t("Adresse e-mail")} <b aria-hidden="true">*</b></span>
                <span className="profile-edit-input-wrap">
                  <AtSign size={17} aria-hidden="true" />
                  <input
                    autoComplete="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </span>
              </label>

              <div className="profile-edit-actions">
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => navigate("/profile")}
                  disabled={saving}
                >
                  {t("Annuler")}
                </button>
                <button className="btn-primary" type="submit" disabled={saving}>
                  {saving ? t("Enregistrement...") : t("Enregistrer")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}
