import { useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useOutletContext } from "react-router-dom";
import api from "@/services/api";
import { enqueueControl, type ControlOperation } from "@/services/offlineSync";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ControlCreate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { permissions } = useOutletContext<{ permissions: string[] }>();
  const canRegister = permissions.includes("controles.register");
  const [qrCode, setQrCode] = useState("");
  const [status, setStatus] = useState<ControlOperation["statut"]>("conforme");
  const [observation, setObservation] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canRegister) {
      setError(t("Vous n’avez pas la permission d’enregistrer un contrôle terrain."));
      return;
    }

    const operation: ControlOperation = {
      client_operation_id: crypto.randomUUID(),
      qr_code: qrCode.trim(),
      statut: status,
      observation: observation.trim() || undefined,
      effectue_at: new Date().toISOString(),
    };

    setSaving(true);
    setError("");
    try {
      if (!navigator.onLine) {
        await enqueueControl(operation);
        navigate("/sync");
        return;
      }

      try {
        await api.post("/api/controles", operation);
        navigate("/controles");
      } catch (caughtError) {
        if (axios.isAxiosError(caughtError) && !caughtError.response) {
          await enqueueControl(operation);
          navigate("/sync");
          return;
        }
        throw caughtError;
      }
    } catch (caughtError) {
      setError(axios.isAxiosError(caughtError)
        ? caughtError.response?.data?.message ?? t("Impossible d'enregistrer le contrôle.")
        : caughtError instanceof Error ? caughtError.message : t("Impossible d'enregistrer le contrôle."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="resource-page">
      <header className="page-header"><h2>{t("Nouveau contrôle terrain")}</h2></header>
      {!canRegister ? (
        <p className="form-error" role="alert">
          
          {t("Vous n’avez pas la permission d’enregistrer un contrôle terrain.")}
        </p>
      ) : (
        <>
          {error && <p className="form-error" role="alert">{error}</p>}
          <form className="user-form" onSubmit={submit}>
            <label htmlFor="control-qr">{t("Code QR du contribuable")}</label>
            <input id="control-qr" required maxLength={80} value={qrCode} onChange={(event) => setQrCode(event.target.value)} autoComplete="off" />
            <label htmlFor="control-status">{t("Résultat du contrôle")}</label>
            <select id="control-status" value={status} onChange={(event) => setStatus(event.target.value as ControlOperation["statut"])}>
              <option value="conforme">{t("Conforme")}</option>
              <option value="paiement_a_effectuer">{t("Paiement à effectuer")}</option>
              <option value="retard">{t("En retard")}</option>
              <option value="non_identifie">{t("Non identifié")}</option>
              <option value="anomalie">{t("Anomalie")}</option>
            </select>
            <label htmlFor="control-observation">{t("Observation")}</label>
            <textarea id="control-observation" maxLength={2000} rows={5} value={observation} onChange={(event) => setObservation(event.target.value)} />
            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={() => navigate("/controles")}>{t("Annuler")}</button>
              <button className="btn-primary" type="submit" disabled={saving}>{saving ? t("Enregistrement...") : navigator.onLine ? t("Enregistrer le contrôle") : t("Enregistrer hors ligne")}</button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
