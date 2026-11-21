import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Preferences {
  upcoming_due: boolean;
  overdue: boolean;
  sync_result: boolean;
}

const preferenceLabels: Array<[keyof Preferences, string]> = [
  ["upcoming_due", "Nouvelles obligations fiscales"],
  ["overdue", "Obligations en retard"],
  ["sync_result", "Résultats de synchronisation"],
];

export default function NotificationSettings() {
  const { t } = useLanguage();
  const [preferences, setPreferences] = useState<Preferences>({
    upcoming_due: true,
    overdue: true,
    sync_result: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/api/notifications/settings")
      .then(({ data }) => {
        if (active) setPreferences((current) => ({ ...current, ...data.preferences }));
      })
      .catch((caughtError: unknown) => {
        if (active) setError(axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger les préférences.")
          : t("Impossible de charger les préférences."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { data } = await api.put("/api/notifications/settings", { preferences });
      setPreferences((current) => ({ ...current, ...data.preferences }));
      setMessage(t("Préférences enregistrées."));
    } catch (caughtError) {
      setError(axios.isAxiosError(caughtError)
        ? caughtError.response?.data?.message ?? t("Impossible d'enregistrer les préférences.")
        : t("Impossible d'enregistrer les préférences."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label={t("Chargement des préférences...")} />;

  return (
    <section className="resource-page">
      <header className="page-header"><h2>{t("Paramètres des notifications")}</h2></header>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <form className="user-form" onSubmit={submit}>
        {preferenceLabels.map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={preferences[key]}
              onChange={(event) => setPreferences({ ...preferences, [key]: event.target.checked })}
            />
            {t(label)}
          </label>
        ))}
        <button className="btn-primary" type="submit" disabled={saving}>{saving ? t("Enregistrement...") : t("Enregistrer")}</button>
      </form>
    </section>
  );
}
