import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  CircleAlert,
  FileText,
  ListFilter,
  LoaderCircle,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/services/api";
import "./NotificationModal.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface NotificationItem {
  id: string;
  read_at: string | null;
  created_at: string;
  data: {
    title?: string;
    message?: string;
    type?: string;
    url?: string;
    obligation_id?: number;
    exoneration_id?: number;
    montant_du?: number | string;
    date_echeance?: string | null;
    [key: string]: unknown;
  };
}

interface NotificationPage {
  data: NotificationItem[];
  next_page_url: string | null;
}

interface NotificationModalProps {
  open: boolean;
  unreadCount: number | null;
  onClose: () => void;
  onUnreadCountChange: (delta: number) => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }

  return fallback;
}

function formatAmount(value: number | string, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(value) || 0)} Ar`;
}

function dateLabel(value: string, t: (message: string) => string, language: "mg" | "fr"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return t("Date inconnue");

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return t("Aujourd’hui");
  if (date.toDateString() === yesterday.toDateString()) return t("Hier");

  return new Intl.DateTimeFormat(localeForLanguage(language), {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function notificationTime(value: string, language: "mg" | "fr"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(localeForLanguage(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function targetUrl(item: NotificationItem): string | null {
  if (item.data.url) return item.data.url;
  if (item.data.obligation_id) return `/obligations/${item.data.obligation_id}`;
  if (item.data.exoneration_id) return `/exonerations/${item.data.exoneration_id}`;
  return null;
}

function iconForNotification(item: NotificationItem) {
  const type = item.data.type ?? "";
  if (type.startsWith("obligation.")) return FileText;
  if (type === "sync.completed") return RefreshCw;
  if (type.includes("exoneration")) return CircleAlert;
  return Bell;
}

export default function NotificationModal({
  open,
  unreadCount,
  onClose,
  onUnreadCountChange,
}: NotificationModalProps) {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    let active = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setLoading(true);
    setError("");
    setItems([]);
    setPage(1);
    setHasMorePages(false);

    api.get<NotificationPage>("/api/notifications", { params: { page: 1 } })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) {
          throw new Error(t("La réponse des notifications est invalide."));
        }
        if (!active) return;
        setItems(data.data);
        setHasMorePages(Boolean(data.next_page_url));
      })
      .catch((caughtError: unknown) => {
        if (active) setError(getErrorMessage(caughtError, t("Impossible de charger les notifications.")));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      active = false;
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const visibleItems = useMemo(
    () => unreadOnly ? items.filter((item) => !item.read_at) : items,
    [items, unreadOnly],
  );
  const unreadTotal = unreadCount ?? items.filter((item) => !item.read_at).length;

  const markRead = async (item: NotificationItem): Promise<boolean> => {
    if (item.read_at) return true;
    if (markingId === item.id) return false;
    setMarkingId(item.id);
    setError("");

    try {
      const { data } = await api.patch<{ read_at: string }>(
        `/api/notifications/${encodeURIComponent(item.id)}/read`,
      );
      setItems((current) => current.map((notification) =>
        notification.id === item.id
          ? { ...notification, read_at: data.read_at }
          : notification,
      ));
      onUnreadCountChange(-1);
      return true;
    } catch (caughtError) {
      setError(getErrorMessage(caughtError, t("Impossible de marquer cette notification comme lue.")));
      return false;
    } finally {
      setMarkingId(null);
    }
  };

  const markAllRead = async () => {
    if (unreadTotal <= 0 || markingAll) return;
    setMarkingAll(true);
    setError("");

    try {
      const { data } = await api.patch<{ updated: number }>("/api/notifications/read-all");
      const updated = Number(data.updated) || 0;
      if (updated > 0) {
        const readAt = new Date().toISOString();
        setItems((current) => current.map((item) =>
          item.read_at ? item : { ...item, read_at: readAt },
        ));
        onUnreadCountChange(-updated);
      }
    } catch (caughtError) {
      setError(getErrorMessage(caughtError, t("Impossible de marquer toutes les notifications comme lues.")));
    } finally {
      setMarkingAll(false);
    }
  };

  const loadMore = async () => {
    if (!hasMorePages || loadingMore) return;
    setLoadingMore(true);
    setError("");

    try {
      const nextPage = page + 1;
      const { data } = await api.get<NotificationPage>("/api/notifications", {
        params: { page: nextPage },
      });
      if (!Array.isArray(data.data)) {
        throw new Error(t("La réponse des notifications est invalide."));
      }
      setItems((current) => [...current, ...data.data]);
      setPage(nextPage);
      setHasMorePages(Boolean(data.next_page_url));
    } catch (caughtError) {
      setError(getErrorMessage(caughtError, t("Impossible de charger davantage de notifications.")));
    } finally {
      setLoadingMore(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="notification-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="notification-modal-title"
        aria-modal="true"
        className={`notification-modal-panel${expanded ? " is-expanded" : ""}`}
        role="dialog"
      >
        <header className="notification-modal-header">
          <div>
            <h2 id="notification-modal-title">{t("Notifications")}</h2>
            <p>{unreadTotal} {unreadTotal === 1 ? t("notification non lue") : t("notifications non lues")}</p>
          </div>
          <div className="notification-modal-header-actions">
            <button
              aria-label={expanded ? t("Réduire le panneau") : t("Agrandir le panneau")}
              className="notification-icon-button"
              onClick={() => setExpanded((current) => !current)}
              type="button"
            >
              {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>
            <button
              aria-label={t("Fermer les notifications")}
              className="notification-icon-button"
              onClick={onClose}
              ref={closeButtonRef}
              type="button"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="notification-modal-toolbar">
          <button
            aria-pressed={unreadOnly}
            className={`notification-filter-button${unreadOnly ? " is-active" : ""}`}
            onClick={() => setUnreadOnly((current) => !current)}
            type="button"
          >
            <ListFilter size={15} />
            {t("Filtres")}
            {unreadOnly && <span>{t("Non lues")}</span>}
          </button>
          <button
            className="notification-mark-all-button"
            disabled={unreadTotal <= 0 || markingAll}
            onClick={() => void markAllRead()}
            type="button"
          >
            {markingAll
              ? <LoaderCircle className="notification-spinner" size={14} />
              : <CheckCheck size={14} />}
            
            {t("Marquer tout lu")}
          </button>
        </div>

        {error && <p className="notification-modal-error" role="alert">{error}</p>}

        <div className="notification-modal-list" aria-live="polite">
          {loading ? (
            <div className="notification-modal-state">
              <LoaderCircle className="notification-spinner" size={20} />
              
              {t("Chargement des notifications…")}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="notification-modal-state">
              <Bell size={22} />
              {unreadOnly ? t("Aucune notification non lue.") : t("Aucune notification pour le moment.")}
            </div>
          ) : (
            visibleItems.map((item, index) => {
              const previous = visibleItems[index - 1];
              const showDate = !previous
                || new Date(previous.created_at).toDateString() !== new Date(item.created_at).toDateString();
              const Icon = iconForNotification(item);
              const destination = targetUrl(item);

              return (
                <div className="notification-modal-item-wrap" key={item.id}>
                  {showDate && (
                    <div className="notification-date-divider">
                      <span>{dateLabel(item.created_at, t, language)}</span>
                    </div>
                  )}
                  <article className={`notification-modal-item${item.read_at ? "" : " is-unread"}`}>
                    <div className="notification-item-avatar" aria-hidden="true">
                      <Icon size={17} />
                    </div>
                    <div className="notification-item-content">
                      <h3>{item.data.title ?? t("Notification")}</h3>
                      {item.data.message && <p>{item.data.message}</p>}
                      <div className="notification-item-meta">
                        <CalendarDays size={12} />
                        {notificationTime(item.created_at, language)}
                        {item.data.date_echeance && <span>{t("Échéance :")} {item.data.date_echeance}</span>}
                        {item.data.montant_du !== undefined && (
                          <span>{t("Montant :")} {formatAmount(item.data.montant_du, localeForLanguage(language))}</span>
                        )}
                      </div>
                      {(destination || !item.read_at) && (
                        <div className="notification-item-actions">
                          {destination && (
                            <Link
                              className="notification-item-link"
                              onClick={(event) => {
                                if (item.read_at) {
                                  onClose();
                                  return;
                                }

                                event.preventDefault();
                                void markRead(item).then((marked) => {
                                  if (!marked) return;
                                  onClose();
                                  navigate(destination);
                                });
                              }}
                              to={destination}
                            >
                              
                              {t("Ouvrir")} <ArrowUpRight size={13} />
                            </Link>
                          )}
                          {!item.read_at && (
                            <button
                              className="notification-item-mark-read"
                              disabled={markingId === item.id}
                              onClick={() => void markRead(item)}
                              type="button"
                            >
                              {markingId === item.id
                                ? <LoaderCircle className="notification-spinner" size={12} />
                                : <Check size={12} />}
                              
                              {t("Marquer comme lue")}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    {!item.read_at && <span className="notification-unread-dot" aria-label={t("Non lue")} />}
                  </article>
                </div>
              );
            })
          )}
        </div>

        {hasMorePages && !loading && (
          <footer className="notification-modal-footer">
            <button
              className="notification-load-more-button"
              disabled={loadingMore}
              onClick={() => void loadMore()}
              type="button"
            >
              {loadingMore && <LoaderCircle className="notification-spinner" size={14} />}
              
              {t("Charger plus")}
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
