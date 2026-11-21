import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import api from "@/services/api";
import { confirmAction } from "@/services/alerts";
import Header from "./Header";
import ProtectedRoute from "@/components/guards/ProtectedRoute";
import Sidebar from "./Sidebar";
import NotificationModal from "@/features/notifications/components/NotificationModal";
import { useLanguage } from "@/i18n/LanguageProvider";

import "./AppLayout.css";

interface ConnectedUser {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  is_active?: boolean;
}

function readCachedSession(): { user: ConnectedUser; permissions: string[] } | null {
  try {
    const cachedUser: unknown = JSON.parse(localStorage.getItem("user") ?? "null");
    const cachedPermissions: unknown = JSON.parse(
      localStorage.getItem("permissions") ?? "[]",
    );

    if (
      !cachedUser ||
      typeof cachedUser !== "object" ||
      !("id" in cachedUser) ||
      !("nom" in cachedUser) ||
      !("email" in cachedUser) ||
      typeof cachedUser.id !== "number" ||
      typeof cachedUser.nom !== "string" ||
      typeof cachedUser.email !== "string"
    ) {
      return null;
    }

    return {
      user: cachedUser as ConnectedUser,
      permissions: Array.isArray(cachedPermissions)
        ? cachedPermissions.filter(
            (permission): permission is string => typeof permission === "string",
          )
        : [],
    };
  } catch {
    return null;
  }
}

function AppLayout() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [cachedSession] = useState(readCachedSession);

  const [user, setUser] = useState<ConnectedUser | null>(cachedSession?.user ?? null);
  const [permissions, setPermissions] = useState<string[]>(cachedSession?.permissions ?? []);
  const [loading, setLoading] = useState(!cachedSession);
  const [authenticated, setAuthenticated] = useState(!!cachedSession);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number | null>(null);
  const canViewNotifications = permissions.includes("notifications.view");

  const closeNotificationPanel = useCallback(() => {
    setNotificationPanelOpen(false);
  }, []);

  const updateNotificationCount = useCallback((delta: number) => {
    setUnreadNotificationsCount((current) =>
      current === null ? null : Math.max(0, current + delta),
    );
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      try {
        const response = await api.get("/api/user", {
          withCredentials: true,
        });

        if (!mounted) {
          return;
        }

        const connectedUser = response.data?.user ?? null;

        const userPermissions = Array.isArray(response.data?.permissions)
          ? response.data.permissions
          : [];

        setUser(connectedUser);
        setPermissions(userPermissions);
        setAuthenticated(!!connectedUser);
      } catch (error: any) {
        console.error("Erreur récupération utilisateur :", error);

        if (!mounted) {
          return;
        }

        setUser(null);
        setPermissions([]);
        setAuthenticated(false);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadUser();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!authenticated || !canViewNotifications) {
      setUnreadNotificationsCount(null);
      return;
    }

    let active = true;
    api.get<{ count: number }>("/api/notifications/unread-count")
      .then(({ data }) => {
        const count = Number(data.count);
        if (active && Number.isFinite(count)) setUnreadNotificationsCount(count);
      })
      .catch((error: unknown) => {
        if (active) console.error("Erreur récupération du nombre de notifications non lues :", error);
      });

    return () => {
      active = false;
    };
  }, [authenticated, canViewNotifications]);

  /*
   * =========================================================
   * DÉCONNEXION
   * =========================================================
   */

  const handleLogout = async () => {
    const confirmed = await confirmAction(
      t("Déconnexion"),
      t("Voulez-vous vraiment vous déconnecter ?"),
      t("Oui"),
      t("Non"),
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.post(
        "/api/logout",
        {},
        {
          withCredentials: true,
        }
      );
    } catch (error) {
      console.error("Erreur lors de la déconnexion :", error);
    } finally {
      localStorage.removeItem("user");
      localStorage.removeItem("permissions");
      localStorage.removeItem("role");

      setUser(null);
      setPermissions([]);
      setAuthenticated(false);

      navigate("/login", {
        replace: true,
      });
    }
  };

  const onMenuClick = () => {
    if (window.matchMedia("(max-width: 700px)").matches) {
      setSidebarOpen((open) => !open);
      return;
    }

    setSidebarCollapsed((collapsed) => !collapsed);
  };

  /*
   * =========================================================
   * TITRE DE LA PAGE
   * =========================================================
   */

  const getPageTitle = (): string => {
    const path = location.pathname;

    if (path === "/dashboard") {
      return t("Tableau de bord");
    }

    if (path.startsWith("/users")) {
      return "Gestion des utilisateurs";
    }

    if (path.startsWith("/permissions")) {
      return "Gestion des permissions";
    }

    if (path.startsWith("/roles")) {
      return "Rôles & permissions";
    }

    if (path.startsWith("/contribuable")) {
      return "Contribuables";
    }

    if (path.startsWith("/taxes")) {
      return "Taxes & redevances";
    }

    if (path.startsWith("/periodicites")) {
      return t("Périodicités");
    }

    if (path.startsWith("/affectations")) {
      return t("Affectations");
    }

    if (path.startsWith("/obligations")) {
      return t("Obligations");
    }

    if (path.startsWith("/exonerations")) {
      return t("Demandes d’exonération");
    }

    if (path.startsWith("/paiements")) {
      return t("Paiements Mobile Money");
    }

    if (path.startsWith("/transactions")) {
      return t("Transactions");
    }

    if (path.startsWith("/agents")) {
      return t("Agents");
    }

    if (path.startsWith("/zones")) {
      return t("Zones & marchés");
    }

    if (path.startsWith("/controles")) {
      return t("Contrôles terrain");
    }

    if (path.startsWith("/notifications")) {
      return t("Notifications");
    }

    if (path.startsWith("/rapports")) {
      return t("Rapports & exports");
    }

    if (path.startsWith("/audit")) {
      return t("Audit");
    }

    if (path.startsWith("/sync")) {
      return t("Synchronisation");
    }

    return t("Tableau de bord");
  };

  return (
    <ProtectedRoute loading={loading} authenticated={authenticated && !!user}>
      {user && (
        <div
          className={`app-layout ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${location.pathname === "/dashboard" ? "dashboard-layout" : ""}`}
        >
          <button
            type="button"
            className="sidebar-scrim"
            aria-label={t("Fermer le menu")}
            hidden={!sidebarOpen}
            onClick={() => setSidebarOpen(false)}
          />
          <Sidebar
            user={user}
            permissions={permissions}
            onLogout={handleLogout}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            isCollapsed={sidebarCollapsed}
          />

          <main className="main-content">
            <Header
              title={t(getPageTitle())}
              user={user}
              onMenuClick={onMenuClick}
              isMenuOpen={sidebarOpen}
              isSidebarCollapsed={sidebarCollapsed}
              isMobile={window.matchMedia("(max-width: 700px)").matches}
              canViewNotifications={canViewNotifications}
              unreadNotificationsCount={unreadNotificationsCount}
              isNotificationPanelOpen={notificationPanelOpen}
              onNotificationsClick={() => setNotificationPanelOpen(true)}
            />
            {canViewNotifications && (
              <NotificationModal
                open={notificationPanelOpen}
                unreadCount={unreadNotificationsCount}
                onClose={closeNotificationPanel}
                onUnreadCountChange={updateNotificationCount}
              />
            )}
            <section className="page-content">
              <Outlet context={{ permissions, user, updateNotificationCount }} />
            </section>
          </main>
        </div>
      )}
    </ProtectedRoute>
  );
}

export default AppLayout;
