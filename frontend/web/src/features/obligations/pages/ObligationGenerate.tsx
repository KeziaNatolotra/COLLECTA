import { useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useOutletContext } from "react-router-dom";
import api from "@/services/api";
import Modal from "@/components/ui/Modal";
import "./Obligation.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface SkippedObligation {
  taxe_id: number;
  contribuable_id: number;
  base_calcul: string | null;
  parametres_manquants?: string[];
  message: string;
}

interface GenerationResult {
  message: string;
  created_count: number;
  skipped_count: number;
  skipped: SkippedObligation[];
}

export default function ObligationGenerate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const outletContext = useOutletContext<{ permissions?: string[] } | null>();
  const permissions = outletContext?.permissions ?? [];
  const canGenerate = permissions.includes("obligations.generate");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<GenerationResult | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGenerating(true);
    setError("");
    setResult(null);

    try {
      const response = await api.post<GenerationResult>("/api/obligations/generate", {});
      setResult(response.data);
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("La génération des obligations a échoué.")
          : t("Une erreur est survenue pendant la génération des obligations."),
      );
    } finally {
      setGenerating(false);
    }
  };

  if (!canGenerate) {
    return <p className="form-error" role="alert">{t("Vous n’avez pas la permission de générer des obligations.")}</p>;
  }

  return (
    <Modal
      open
      title={t("Générer les obligations")}
      className="user-modal-panel obligation-modal-panel"
      onClose={() => navigate("/obligations")}
    >
      <div className="obligation-modal-content">

        {error && <p className="form-error" role="alert">{error}</p>}

        <form className="obligation-modal-form" onSubmit={submit}>
          <p className="obligation-gen-summary">
            
            {t("Cette action génère en une seule fois les obligations correspondant à toutes les affectations et taxes actives pour les contribuables concernés. La date du jour est utilisée et les obligations déjà existantes ne sont pas dupliquées.")}
          </p>

          <div className="obligation-modal-actions">
            <button className="btn-secondary" type="button" onClick={() => navigate("/obligations")} disabled={generating}>
              
              {t("Retour")}
            </button>
            <button className="btn-primary" type="submit" disabled={generating || Boolean(error)}>
              {generating ? t("Génération en cours...") : t("Générer automatiquement")}
            </button>
          </div>
        </form>

        {result && (
          <section className="obligation-modal-content" style={{ padding: "18px 0 0" }} aria-live="polite">
            <p className="obligation-gen-summary">
              {result.created_count === 0 && result.skipped_count === 0
                ? t("Aucune nouvelle obligation n’a été créée. Les obligations sont peut-être déjà présentes ou aucune affectation active n’est applicable.")
                : result.message}
            </p>
            <p style={{ marginTop: 12 }}>
              
              {t("Obligations créées :")} <strong>{result.created_count}</strong>
              {" · "}
              
              {t("Ignorées :")} <strong>{result.skipped_count}</strong>
            </p>

            {result.skipped.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <h3>{t("Contribuables ignorés")}</h3>
                <ul>
                  {result.skipped.map((item, index) => (
                    <li key={`${item.taxe_id}-${item.contribuable_id}-${index}`}>
                      
                      {t("Taxe #")}{item.taxe_id}{t(", contribuable #")}{item.contribuable_id}: {item.message}
                      {item.parametres_manquants?.length
                        ? ` Paramètres à saisir : ${item.parametres_manquants.join(", ")}.`
                        : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}