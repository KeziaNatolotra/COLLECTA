import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ContribuableType {
  id: number;
  nom: string;
  description: string | null;
}

export default function ContribuableTypeEdit() {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) {
      setError(t("Identifiant du type manquant."));
      setLoading(false);
      return;
    }

    api
      .get(`/api/contribuables-types/${id}`)
      .then((response) => {
        const type: ContribuableType =
          response.data.contribuable_type ??
          response.data.contribuables_type;
        setNom(type.nom);
        setDescription(type.description ?? "");
      })
      .catch((caughtError: unknown) => {
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de charger ce type.")
            : t("Impossible de charger ce type.")
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) {
      setError(t("Identifiant du type manquant."));
      return;
    }

    setSaving(true);
    setError("");

    try {
      await api.put(`/api/contribuables-types/${id}`, {
        nom,
        description: description || null,
      });
      navigate(`/contribuables-types/${id}`);
    } catch (caughtError) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
              t("Impossible de modifier le type.")
          : t("Impossible de modifier le type.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page-container">
      <header className="page-header">
        <div>
          <h2>{t("Modifier un type de contribuable")}</h2>
          <p>{t("Mettez à jour le nom ou la description.")}</p>
        </div>
      </header>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        null
      ) : (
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
            {saving ? t("Enregistrement...") : t("Enregistrer")}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate(`/contribuables-types/${id}`)}
          >
            
            {t("Annuler")}
          </button>
        </form>
      )}
    </section>
  );
}