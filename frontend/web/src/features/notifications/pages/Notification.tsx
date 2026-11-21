import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useOutletContext } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface NotificationItem {
  id: string;
  read_at: string | null;
  created_at: string;
  data: {
    title?: string;
    message?: string;
    obligation_id?: number;
    change_request_id?: number;
    status?: string;
    url?: string;
    [key: string]: unknown;
  };
}

export default function Notification() {
  const { t, language } = useLanguage();
  const { updateNotificationCount } = useOutletContext<{
    updateNotificationCount: (delta: number) => void;
  }>();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/api/notifications", { params: { page } })
      .then(({ data }) => {
        if (active) {
          setItems(data.data);
          setHasMorePages(data.next_page_url != null);
        }
      })
      .catch((caughtError: unknown) => {
        if (active) setError(axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger les notifications.")
          : t("Impossible de charger les notifications."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page]);

  const markRead = async (item: NotificationItem) => {
    setError("");
    try {
      await api.patch(`/api/notifications/${encodeURIComponent(item.id)}/read`);
      setItems((current) => current.map((notification) =>
        notification.id === item.id ? { ...notification, read_at: new Date().toISOString() } : notification,
      ));
      if (!item.read_at) updateNotificationCount(-1);
    } catch (caughtError) {
      setError(axios.isAxiosError(caughtError)
        ? caughtError.response?.data?.message ?? t("Impossible de marquer cette notification comme lue.")
        : t("Impossible de marquer cette notification comme lue."));
    }
  };

  return (
    <section className="resource-page">
      <header className="page-header"><h2>{t("Notifications")}</h2></header>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <Loading label={t("Chargement des notifications...")} /> : (
        <>
          {!error && (
            <PageStatistics items={[
              { label: "Notifications affichées", value: items.length },
              { label: "Non lues", value: items.filter((item) => !item.read_at).length },
              { label: "Lues", value: items.filter((item) => Boolean(item.read_at)).length },
            ]} />
          )}
          {items.length === 0 ? (
            <p>{t("Aucune notification.")}</p>
          ) : (
            <div className="table-container">
              <table>
                <thead><tr><th>{t("Titre")}</th><th>{t("Message")}</th><th>{t("Date")}</th><th>{t("État")}</th><th>{t("Actions")}</th></tr></thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.data.title ?? t("Notification")}</td>
                      <td>{item.data.message ?? "—"}</td>
                      <td>{new Date(item.created_at).toLocaleString(localeForLanguage(language))}</td>
                      <td>{t(item.read_at ? "Lue" : "Non lue")}</td>
                      <td>
                        {!item.read_at && <button className="btn-secondary" type="button" onClick={() => void markRead(item)}>{t("Marquer lue")}</button>}
                        {item.data.obligation_id && <Link to={`/obligations/${item.data.obligation_id}`}>{t("Obligation")}</Link>}
                        {item.data.url && (
                          <Link to={item.data.url}>
                            {item.data.status === "pending" &&
                            item.data.change_request_id
                              ? t("Examiner la demande")
                              : t("Ouvrir")}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {!loading && (
        <PaginationControls
          page={page}
          hasNextPage={hasMorePages}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
