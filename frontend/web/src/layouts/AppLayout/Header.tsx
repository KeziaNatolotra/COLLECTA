import { Bell, Menu, UserRound, X } from "lucide-react";
import LanguageSwitcher from "@/i18n/LanguageSwitcher";
import { useLanguage } from "@/i18n/LanguageProvider";

interface HeaderUser {
  nom: string;
  prenom?: string | null;
  email: string;
}

interface HeaderProps {
  title: string;
  user: HeaderUser;
  onMenuClick: () => void;
  isMenuOpen: boolean;
  isSidebarCollapsed: boolean;
  isMobile: boolean;
  canViewNotifications: boolean;
  unreadNotificationsCount: number | null;
  isNotificationPanelOpen: boolean;
  onNotificationsClick: () => void;
}

export default function Header({
  user,
  onMenuClick,
  isMenuOpen,
  isSidebarCollapsed,
  isMobile,
  canViewNotifications,
  unreadNotificationsCount,
  isNotificationPanelOpen,
  onNotificationsClick,
}: HeaderProps) {
  const { t, language } = useLanguage();

  return (

<header className="page-header">
  <div className="header-actions">
    <button
      type="button"
      className="header-menu-button"
      aria-label={
        isMobile
          ? isMenuOpen
            ? t("Fermer le menu")
            : t("Ouvrir le menu")
          : isSidebarCollapsed
            ? t("Développer le menu")
            : t("Réduire le menu")
      }
      aria-expanded={isMobile ? isMenuOpen : !isSidebarCollapsed}
      onClick={onMenuClick}
    >
      {isMenuOpen ? (
        <X size={20} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Menu size={20} strokeWidth={2} aria-hidden="true" />
      )}
    </button>
  </div>

  <div className="header-user">
    {canViewNotifications && (
      <button
        type="button"
        className="header-icon-button"
        aria-label={`${t("Notifications")}${unreadNotificationsCount ? `, ${unreadNotificationsCount} ${t("non lues")}` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={isNotificationPanelOpen}
        onClick={onNotificationsClick}
      >
        <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
        {!!unreadNotificationsCount && (
          <span className="header-notification-count">
            {unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount}
          </span>
        )}
      </button>
    )}

    <LanguageSwitcher />

    <div className="header-date">
      <span>
        {new Date().toLocaleDateString(language === "mg" ? "mg-MG" : "fr-FR", {
          month: "short",
          day: "numeric",
        })}
        ,{" "}
        {new Date().toLocaleTimeString(language === "mg" ? "mg-MG" : "fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })}
      </span>
    </div>

    <div className="header-avatar" role="img" aria-label={`${t("Profil de")} ${user.nom}`}>
      <UserRound size={18} strokeWidth={1.8} aria-hidden="true" />
    </div>
  </div>
</header>

  );
}
