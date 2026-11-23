import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  KeyRound,
  Receipt,
  CalendarDays,
  Link2,
  ClipboardList,
  UserRoundCog,
  MapPin,
  SearchCheck,
  BarChart3,
  Shield,
  RefreshCw,
  LogOut,
  Banknote,
  ArrowLeftRight,
  FileText,
  QrCode,
  UserRound,
} from "lucide-react";

import "./Sidebar.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface SidebarUser {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
}

interface SidebarProps {
  user: SidebarUser | null;
  permissions: string[];
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
}

interface MenuItem {
  key: string;
  label: string;
  path: string;
  section: string;
  permission?: string;
  permissions?: string[];
  icon: React.ElementType;
}

const menuItems: MenuItem[] = [
  {
    key: "dashboard",
    label: "Tableau de bord",
    path: "/dashboard",
    section: "Espace de travail",
    icon: LayoutDashboard,
  },
  {
    key: "users",
    label: "Gestion des utilisateurs",
    path: "/users",
    section: "Administration",
    permission: "users.view",
    icon: Users,
  },
  {
    key: "password-reset-requests",
    label: "Demandes de réinitialisation",
    path: "/password-reset-requests",
    section: "Administration",
    permission: "users.view",
    icon: KeyRound,
  },
  {
    key: "roles",
    label: "Rôles",
    path: "/roles",
    section: "Administration",
    permissions: ["roles.view", "permissions.view"],
    icon: ShieldCheck,
  },
  {
    key: "permissions",
    label: "Permissions",
    path: "/permissions",
    section: "Administration",
    permission: "permissions.view",
    icon: KeyRound,
  },
  {
    key: "contribuable",
    label: "Contribuables",
    path: "/contribuable",
    section: "Dossiers fiscaux",
    permission: "contribuables.view",
    icon: Users,
  },
  {
    key: "taxes",
    label: "Taxes & redevances",
    path: "/taxes",
    section: "Dossiers fiscaux",
    permission: "taxes.view",
    icon: Receipt,
  },
  {
    key: "periodicites",
    label: "Périodicités",
    path: "/periodicites",
    section: "Référentiels",
    permission: "periodicites.view",
    icon: CalendarDays,
  },
  {
    key: "affectations",
    label: "Affectations",
    path: "/affectations",
    section: "Dossiers fiscaux",
    permission: "affectations.view",
    icon: Link2,
  },
  {
    key: "obligations",
    label: "Obligations",
    path: "/obligations",
    section: "Dossiers fiscaux",
    permission: "obligations.view",
    icon: ClipboardList,
  },
  {
    key: "exonerations",
    label: "Exonérations",
    path: "/exonerations",
    section: "Dossiers fiscaux",
    permission: "exonerations.view",
    icon: FileText,
  },
  {
    key: "paiements",
    label: "Paiements",
    path: "/paiements",
    section: "Encaissements",
    permission: "paiements.view",
    icon: Banknote,
  },
  {
    key: "transactions",
    label: "Transactions",
    path: "/transactions",
    section: "Encaissements",
    permission: "transactions.view",
    icon: ArrowLeftRight,
  },
  {
    key: "agents",
    label: "Agents",
    path: "/agents",
    section: "Terrain",
    permission: "agents.view",
    icon: UserRoundCog,
  },
  {
    key: "zones",
    label: "Zones & marchés",
    path: "/zones",
    section: "Terrain",
    permissions: ["zones.view", "marches.view"],
    icon: MapPin,
  },
  {
    key: "controles",
    label: "Contrôles terrain",
    path: "/controles",
    section: "Terrain",
    permission: "controles.view",
    icon: SearchCheck,
  },
  {
    key: "rapports",
    label: "Rapports",
    path: "/rapports",
    section: "Suivi",
    permission: "rapports.view",
    icon: BarChart3,
  },
  {
    key: "audit",
    label: "Audit",
    path: "/audit",
    section: "Administration",
    permission: "audit.view",
    icon: Shield,
  },
  {
    key: "sync",
    label: "Synchronisation",
    path: "/sync",
    section: "Terrain",
    permission: "offline.sync",
    icon: RefreshCw,
  },
  {
    key: "carte-qr",
    label: "Ma carte QR",
    path: "/profile",
    section: "Mon espace",
    icon: QrCode,
  },
];

function Sidebar({
  user,
  permissions,
  onLogout,
  isOpen,
  onClose,
  isCollapsed,
}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const hasPermission = (permission: string): boolean => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (requiredPermissions: string[]): boolean => {
    return requiredPermissions.some((permission) =>
      permissions.includes(permission)
    );
  };

  const canDisplayItem = (item: MenuItem): boolean => {
    if (item.key === "carte-qr") {
      return user?.role === "contribuables";
    }

    if (item.key === "zones" && user?.role === "agent_collecteur") {
      return false;
    }

    if (item.key === "paiements" && user?.role === "contribuables") {
      return true;
    }

    if (item.permissions) {
      return hasAnyPermission(item.permissions);
    }

    if (item.permission) {
      return hasPermission(item.permission);
    }

    return true;
  };

  const getActivePage = (): string => {
    const path = location.pathname;

    if (path === "/dashboard") return "dashboard";

    if (path.startsWith("/contribuables-types")) return "contribuable-types";

    if (path.startsWith("/users")) return "users";

    if (path.startsWith("/password-reset-requests")) return "password-reset-requests";

    if (path.startsWith("/roles")) return "roles";

    if (path.startsWith("/contribuable")) {
      return "contribuable";
    }

    if (path.startsWith("/taxes")) return "taxes";

    if (path.startsWith("/periodicites")) {
      return "periodicites";
    }

    if (path.startsWith("/affectations")) {
      return "affectations";
    }

    if (path.startsWith("/obligations")) {
      return "obligations";
    }

    if (path.startsWith("/exonerations")) return "exonerations";

    if (path.startsWith("/paiements")) return "paiements";

    if (path.startsWith("/transactions")) return "transactions";

    if (path.startsWith("/qr")) return "qr";

    if (path.startsWith("/agents")) return "agents";

    if (path.startsWith("/zones")) return "zones";

    if (path.startsWith("/controles")) return "controles";


    if (path.startsWith("/rapports")) return "rapports";

    if (path.startsWith("/audit")) return "audit";

    if (path.startsWith("/sync")) return "sync";

    return "dashboard";
  };

  const activePage = getActivePage();
  const visibleItems = menuItems.filter(canDisplayItem);

  const formatRole = (role?: string): string => {
    if (!role) {
      return "";
    }

    switch (role) {
      case "administrateur":
        return t("Administrateur");

      case "responsable_commune":
        return t("Responsable communal");

      case "responsable_financière":
        return t("Responsable financière");

      case "agent_collecteur":
        return t("Agent collecteur");

      case "contribuables":
        return t("Contribuable");

      default:
        return role;
    }
  };

  return (

<aside
  className={`sidebar ${isOpen ? "is-open" : ""} ${
    isCollapsed ? "is-collapsed" : ""
  }`}
>
  {/* Logo */}
  <div className="sidebar-brand">
    <a
      href="/"
      className="brand-link"
      aria-label={t("Accueil Collecta")}
      onClick={(event) => {
        event.preventDefault();
        navigate("/");
        onClose();
      }}
    >
      <img src="/logo.svg" alt="" className="brand-logo" />
    </a>
  </div>

  {/* Navigation principale */}
  <nav className="sidebar-nav" aria-label={t("Navigation principale")}>
    <div className="sidebar-section-label">
      {t("Navigation")}
    </div>

    {visibleItems.map((item) => {
      const Icon = item.icon;

      const isActive =
        item.key === "carte-qr"
          ? location.pathname.endsWith("/QR")
          : item.key === "profile"
            ? location.pathname.startsWith("/profile")
            : activePage === item.key;

      const path =
        item.key === "carte-qr" && user
          ? `/contribuable/${user.id}/QR`
          : item.path;

      return (
        <button
          key={item.key}
          type="button"
          className={`nav-item ${isActive ? "active" : ""}`}
          aria-label={t(item.label)}
          title={isCollapsed ? t(item.label) : undefined}
          aria-current={isActive ? "page" : undefined}
          onClick={() => {
            navigate(path);
            onClose();
          }}
        >
          <span className="nav-icon-wrap" aria-hidden="true">
            <Icon
              className="nav-icon"
              size={19}
              strokeWidth={1.8}
            />
          </span>

          <span className="nav-label">{t(item.label)}</span>

          {isActive && (
            <span className="nav-active-dot" aria-hidden="true" />
          )}
        </button>
      );
    })}

    {/* Section secondaire */}
    <div className="sidebar-section-label sidebar-section-secondary">
      {t("Plus")}
    </div>

    <button
      type="button"
      className={`nav-item ${
        location.pathname.startsWith("/profile") ? "active" : ""
      }`}
      title={isCollapsed ? t("Mon profil") : undefined}
      onClick={() => {
        navigate("/profile");
        onClose();
      }}
    >
      <span className="nav-icon-wrap" aria-hidden="true">
        <UserRound size={19} strokeWidth={1.8} />
      </span>
      <span className="nav-label">{t("Mon profil")}</span>
    </button>
  </nav>

  {/* Profil et déconnexion */}
  <div className="sidebar-footer">
    <div className="user-card">

      <div className="user-info">
        <div className="user-name">
          {user
            ? `${user.nom || ""} ${user.prenom || ""}`.trim()
            : t("Utilisateur")}
        </div>

        <div className="user-role">
          {formatRole(user?.role)}
        </div>
      </div>
    </div>

    <button
      type="button"
      className="logout-btn"
      aria-label={t("Déconnexion")}
      title={isCollapsed ? t("Déconnexion") : undefined}
      onClick={() => {
        onClose();
        onLogout();
      }}
    >
      <LogOut size={18} strokeWidth={1.8} />
      <span>{t("Déconnexion")}</span>
    </button>
  </div>
</aside>

  );
}

export default Sidebar;
