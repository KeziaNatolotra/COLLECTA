import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import "@/features/users/pages/UserModals.css";
import "./Agent.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Zone {
  id: number;
  nom: string;
}

export default function AgentZones() {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [zones, setZones] = useState<Zone[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const closeModal = () => navigate(id ? `/agents/${id}` : "/agents");

  useEffect(() => {
    if (!id) return;

    let active = true;
    Promise.all([
      api.get("/api/zones"),
      api.get(`/api/agents/${encodeURIComponent(id)}/zones`),
    ])
      .then(([zoneResponse, assignedResponse]) => {
        if (!active) return;
        const availableZones = Array.isArray(zoneResponse.data)
          ? zoneResponse.data
          : zoneResponse.data.data ?? [];
        setZones(availableZones);
        setSelected(assignedResponse.data.zones.map((zone: Zone) => zone.id));
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger les zones de l'agent.")
            : t("Impossible de charger les zones de l'agent."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setSaving(true);
    setError("");

    try {
      await api.put(`/api/agents/${encodeURIComponent(id)}/zones`, {
        zone_ids: selected,
      });
      closeModal();
    } catch (caughtError) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible d'enregistrer les zones.")
          : t("Impossible d'enregistrer les zones."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={t("Zones affectées à l'agent")}
      className="user-modal-panel agent-modal-panel"
      onClose={closeModal}
    >
      <div className="user-modal-content agent-modal-content">
        <p className="user-modal-description">
          
          {t("Sélectionnez les zones de collecte accessibles à cet agent.")}
        </p>

        {!id ? (
          <div className="user-modal-alert is-error" role="alert">
            
            {t("Identifiant de l'agent manquant.")}
          </div>
        ) : (
          <>
            {error && (
              <div className="user-modal-alert is-error" role="alert">
                {error}
              </div>
            )}

            {loading ? (
              <p className="user-modal-status" role="status">
                
                {t("Chargement des zones…")}
              </p>
            ) : (
              <form className="agent-zones-form" onSubmit={submit}>
                {zones.map((zone) => (
                  <label className="agent-zone-option" key={zone.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(zone.id)}
                      onChange={(event) =>
                        setSelected((current) =>
                          event.target.checked
                            ? [...current, zone.id]
                            : current.filter((zoneId) => zoneId !== zone.id),
                        )
                      }
                    />
                    <span>{zone.nom}</span>
                  </label>
                ))}

                {zones.length === 0 && (
                  <p className="user-modal-empty">{t("Aucune zone disponible.")}</p>
                )}

                <div className="user-modal-actions">
                  <button
                    className="user-modal-button is-secondary"
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    
                    {t("Annuler")}
                  </button>
                  <button
                    className="user-modal-button is-primary"
                    type="submit"
                    disabled={saving}
                  >
                    {saving ? t("Enregistrement…") : t("Enregistrer")}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
