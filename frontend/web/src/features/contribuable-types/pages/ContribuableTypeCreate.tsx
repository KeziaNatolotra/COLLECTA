import { useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ContribuableTypeCreate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.post("/api/contribuables-types", {
        nom,
        description: description || null,
      });
      navigate("/contribuables-types");
    } catch (caughtError) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de créer le type.")
          : t("Impossible de créer le type.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page-container">
      <header className="page-header">
        <div>
          <h2>{t("Créer un type de contribuable")}</h2>
          <p>{t("Définissez une catégorie pour les contribuables.")}</p>
        </div>
      </header>

      {error && <p className="form-error">{error}</p>}

      <form className="user-form" onSubmit={submit}>
        <label>
          
          {t("Nom")}
          <input
            value={nom}
            onChange={(event) => setNom(event.target.value)}
            maxLength={255}
            required
          />
        </label>

        <label>
          
          {t("Description")}
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? t("Enregistrement...") : t("Créer le type")}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => navigate("/contribuables-types")}
        >
          
          {t("Annuler")}
        </button>
      </form>
    </section>
  );
}