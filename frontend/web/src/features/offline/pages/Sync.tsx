import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import PageStatistics from "@/components/ui/PageStatistics";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";
import {
  readQueue,
  readReferenceCache,
  removeQueuedControl,
  saveReferenceCache,
  synchronizeQueue,
  type CachedReferenceData,
  type ControlOperation,
  type SyncResult,
} from "@/services/offlineSync";

export default function Sync() {
  const { t, language } = useLanguage();
  const [queue, setQueue] = useState<ControlOperation[]>([]);
  const [cache, setCache] = useState<CachedReferenceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [results, setResults] = useState<SyncResult[]>([]);

  const refreshLocalData = useCallback(async () => {
    const [queued, cached] = await Promise.all([readQueue(), readReferenceCache()]);
    setQueue(queued);
    setCache(cached);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([readQueue(), readReferenceCache()])
      .then(([queued, cached]) => {
        if (!active) return;
        setQueue(queued);
        setCache(cached);
      })
      .catch((caughtError: unknown) => {
        if (active) setError(caughtError instanceof Error ? caughtError.message : t("Impossible de lire les données hors ligne."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const downloadCache = async () => {
    setWorking(true);
    setError("");
    setMessage("");
    try {
      const { data } = await api.get("/api/sync/cache");
      const nextCache: CachedReferenceData = {
        key: "taxpayers",
        synced_at: data.synced_at,
        taxpayers: data.taxpayers,
      };
      await saveReferenceCache(nextCache);
      setCache(nextCache);
      setMessage(`${nextCache.taxpayers.length} contribuable(s) mis en cache.`);
    } catch (caughtError) {
      setError(axios.isAxiosError(caughtError)
        ? caughtError.response?.data?.message ?? t("Impossible de télécharger le cache des contribuables.")
        : t("Impossible de télécharger le cache des contribuables."));
    } finally {
      setWorking(false);
    }
  };

  const sync = async () => {
    setWorking(true);
    setError("");
    setMessage("");
    setResults([]);
    try {
      const syncedResults = await synchronizeQueue();
      setResults(syncedResults);
      await refreshLocalData();
      setMessage(syncedResults.length === 0
        ? t("Aucune opération en attente.")
        : `${syncedResults.filter((result) => result.status !== "conflict").length} opération(s) synchronisée(s).`);
    } catch (caughtError) {
      setError(axios.isAxiosError(caughtError)
        ? caughtError.response?.data?.message ?? t("La synchronisation a échoué. Les opérations restent dans la file locale.")
        : caughtError instanceof Error ? caughtError.message : t("La synchronisation a échoué."));
    } finally {
      setWorking(false);
    }
  };

  const discard = async (id: string) => {
    setError("");
    try {
      await removeQueuedControl(id);
      await refreshLocalData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("Impossible de supprimer cette opération."));
    }
  };

  if (loading) return <Loading label={t("Chargement de la synchronisation...")} />;

  return (
    <section className="resource-page">
      <header className="page-header"><h2>{t("Synchronisation hors ligne")}</h2></header>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <div className="modal-actions">
        <button className="btn-secondary" type="button" onClick={() => void downloadCache()} disabled={working || !navigator.onLine}>
          
          {t("Télécharger le cache des contribuables")}
        </button>
        <button className="btn-primary" type="button" onClick={() => void sync()} disabled={working || !navigator.onLine}>
          {working ? "Synchronisation..." : `Synchroniser (${queue.length})`}
        </button>
      </div>
      <p role="status">
        {navigator.onLine ? t("Connexion disponible.") : t("Hors ligne : les contrôles seront enregistrés sur cet appareil.")}
      </p>
      <p>
        {t("Cache local :")} {cache ? `${cache.taxpayers.length} contribuable(s), mis à jour le ${new Date(cache.synced_at).toLocaleString(localeForLanguage(language))}` : t("non téléchargé")}.
      </p>
      <PageStatistics items={[
        { label: "Opérations en attente", value: queue.length },
        { label: "Contribuables en cache", value: cache?.taxpayers.length ?? 0 },
        { label: "Résultats affichés", value: results.length },
      ]} />
      {results.length > 0 && (
        <div className="table-container">
          <table>
            <thead><tr><th>{t("Opération")}</th><th>{t("Résultat")}</th><th>{t("Détail")}</th></tr></thead>
            <tbody>{results.map((result) => (
              <tr key={result.client_operation_id}>
                <td>{result.client_operation_id}</td>
                <td>{result.status}</td>
                <td>{result.message ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <h3>{t("Opérations en attente (")}{queue.length})</h3>
      {queue.length === 0 ? <p>{t("Aucune opération locale en attente.")}</p> : (
        <div className="table-container">
          <table>
            <thead><tr><th>{t("QR Code")}</th><th>{t("Statut")}</th><th>{t("Date")}</th><th></th></tr></thead>
            <tbody>{queue.map((operation) => (
              <tr key={operation.client_operation_id}>
                <td>{operation.qr_code}</td>
                <td>{operation.statut}</td>
                <td>{new Date(operation.effectue_at).toLocaleString(localeForLanguage(language))}</td>
                <td><button className="btn-secondary" type="button" onClick={() => void discard(operation.client_operation_id)}>{t("Supprimer")}</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
