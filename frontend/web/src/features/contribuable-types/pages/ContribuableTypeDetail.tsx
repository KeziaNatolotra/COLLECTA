import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ContribuableType {
  id: number;
  nom: string;
  description: string | null;
}

export default function ContribuableTypeDetail() {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [type, setType] = useState<ContribuableType | null>(null);
  const [loading, setLoading] = useState(true);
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
        setType(
          response.data.contribuable_type ??
            response.data.contribuables_type
        );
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

  return (
    <section className="page-container">
      <header className="page-header">
        <div>
          <h2>{t("Détail du type de contribuable")}</h2>
          {type && <p>{type.nom}</p>}
        </div>
        {type && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate(`/contribuables-types/${type.id}/edit`)}
          >
            
            {t("Modifier")}
          </button>
        )}
      </header>

      {loading ? (
        null
      ) : error ? (
        <p className="form-error">{error}</p>
      ) : type ? (
        <dl>
          <dt>{t("Nom")}</dt>
          <dd>{type.nom}</dd>
          <dt>{t("Description")}</dt>
          <dd>{type.description || "—"}</dd>
        </dl>
      ) : null}

      <button
        type="button"
        className="btn-secondary"
        onClick={() => navigate("/contribuables-types")}
      >
        
        {t("Retour à la liste")}
      </button>
    </section>
  );
}