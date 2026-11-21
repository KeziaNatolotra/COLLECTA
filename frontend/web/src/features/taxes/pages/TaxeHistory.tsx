import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import Modal from "@/components/ui/Modal";
import PageStatistics from "@/components/ui/PageStatistics";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface TaxeAudit {
  id: number;
  action: string;
  description?: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  created_at: string;
  actor?: { nom?: string; prenom?: string };
}

export default function TaxeHistory() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [items, setItems] = useState<TaxeAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;
    api.get(`/api/taxes/${encodeURIComponent(id)}/history`)
      .then(({ data }) => {
        if (active) setItems(data.data);
      })
      .catch((caughtError: unknown) => {
        if (active) setError(axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger l'historique.")
          : t("Impossible de charger l'historique."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const closeModal = () => navigate(id ? `/taxes/${id}` : "/taxes");

  return (
    <Modal
      open
      title={t("Historique de la taxe")}
      className="user-modal-panel taxe-modal-panel taxe-history-modal"
      onClose={closeModal}
    >
      <section className="resource-page taxe-modal-content">
        {!id ? (
          <p className="form-error" role="alert">
            
            {t("Identifiant de la taxe manquant.")}
          </p>
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : loading ? (
          <Loading label={t("Chargement de l'historique...")} />
        ) : (
          <>
            <PageStatistics items={[
              { label: "Modifications affichées", value: items.length },
              { label: "Acteurs distincts", value: new Set(items.map((item) => item.actor ? `${item.actor.nom ?? ""} ${item.actor.prenom ?? ""}`.trim() : "").filter(Boolean)).size },
            ]} />
            {items.length === 0 ? (
              <p>{t("Aucune modification enregistrée.")}</p>
            ) : (
              <div className="table-container taxe-history-table">
                <table>
                  <thead>
                    <tr>
                      <th>{t("Date")}</th>
                      <th>{t("Acteur")}</th>
                      <th>{t("Action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>{new Date(item.created_at).toLocaleString(localeForLanguage(language))}</td>
                        <td>{`${item.actor?.nom ?? ""} ${item.actor?.prenom ?? ""}`.trim() || "—"}</td>
                        <td>{item.description ?? item.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </Modal>
  );
}
