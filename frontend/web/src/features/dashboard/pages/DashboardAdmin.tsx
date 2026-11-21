import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import api from "@/services/api";
import AddUserForm from "@/features/users/components/AddUserForm";
import { readQueue } from "@/services/offlineSync";
import "./DashboardAdmin.css";

import {
  UserRound,
  Building2,
  Phone,
  MapPin,
  BriefcaseBusiness,
  FileText,
  IdCard,
  Store,
  ShieldCheck,
  Pencil,
  AlertCircle,
  ArrowRight,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ClipboardList,
  TrendingUp,
  UsersRound,
  Wallet,
  KeyRound,
  type LucideIcon,
} from "lucide-react";
import AddContribuableForm from "@/features/contribuables/components/AddContribuableForm";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface DashboardMetric {
  label: string;
  value: string | null;
  detail: string | null;
  icon: LucideIcon;
}

interface DashboardOverview {
  stats: {
    taxpayers: number | null;
    active_agents: number | null;
    obligations: number | null;
    late_obligations: number | null;
    month_revenue: number | null;
    month_cash_revenue: number | null;
  };
  monthly_revenue: Array<{ period: string; total: number }>;
  monthly_obligations: Array<{ period: string; total: number }>;
  obligation_statuses: Record<string, number>;
  recent_payments: Array<{
    id: number;
    amount: number;
    status: string;
    created_at: string | null;
    taxpayer: string;
    tax: string | null;
    operator: string | null;
    moyen: string;
    remaining_amount: number;
  }>;
  top_taxpayers: Array<{ id: number; name: string; total_paid: number }>;
  recent_logins: Array<{
    id: string;
    user_name: string;
    user_role: string;
    created_at: string | null;
  }>;
  admin_dashboard: {
    stats: {
      total_users: number;
      active_users: number;
      taxpayers: number;
      collectors: number;
    };
    role_distribution: Array<{ role: string; total: number }>;
    recent_activity: Array<{
      id: string;
      action: string;
      description: string;
      actor_name: string;
      actor_role: string;
      created_at: string | null;
    }>;
    alerts: {
      disabled_accounts: number;
      unusual_operations: number | null;
    };
  } | null;
  collector_dashboard: {
    agent: {
      zones: string[];
      fokontany: string[];
    };
    stats: {
      today_collections: number | null;
      today_amount: number | null;
      controlled_taxpayers: number | null;
    };
    cash_reconciliation: {
      collected: number;
      transferred: number;
      difference: number;
    } | null;
    due_obligations: Array<{
      id: number;
      taxpayer: string;
      reference: string | null;
      tax: string | null;
      remaining_amount: number;
      due_date: string | null;
      status: string;
    }>;
    recent_controls: Array<{
      id: number;
      taxpayer: string;
      reference: string | null;
      zone: string | null;
      fokontany: string | null;
      status: string;
      observation: string | null;
      effectue_at: string | null;
    }>;
    controls_to_do: Array<{
      id: number;
      name: string;
      reference: string | null;
      zone: string | null;
      fokontany: string | null;
    }>;
    last_sync_at: string | null;
  } | null;
  financial_dashboard: {
    stats: {
      total_collected: number | null;
      total_unpaid: number | null;
      registered_payments: number | null;
      overdue_obligations: number | null;
    };
    revenue_periods: {
      daily: number | null;
      monthly: number | null;
      annual: number | null;
    };
    payment_breakdown: Array<{
      tax: string;
      nature: string;
      payments_count: number;
      total: number;
    }>;
    pending_payments: Array<{
      id: number;
      amount: number;
      moyen: string;
      taxpayer: string;
      tax: string | null;
      reference: string | null;
      operator: string | null;
      created_at: string | null;
      callback_received: boolean;
      virement_montant: number | null;
      virement_reference: string | null;
      virement_effectue_at: string | null;
    }>;
    unpaid_obligations: Array<{
      id: number;
      taxpayer: string;
      reference: string | null;
      tax: string | null;
      remaining_amount: number;
      due_date: string | null;
      status: string;
    }>;
    partial_obligations: Array<{
      id: number;
      taxpayer: string;
      reference: string | null;
      tax: string | null;
      remaining_amount: number;
      due_date: string | null;
      status: string;
    }>;
    exonerations: {
      total: number | null;
      total_amount: number | null;
      recent: Array<{
        id: number;
        taxpayer: string;
        tax: string | null;
        amount: number;
        registered_at: string | null;
      }>;
    };
    alerts: {
      unconfirmed_payments: number | null;
      duplicate_references: number | null;
    };
  } | null;
}

function formatAmount(amount: number, language: "mg" | "fr"): string {
  return `${new Intl.NumberFormat(localeForLanguage(language), {
    maximumFractionDigits: 0,
  }).format(amount)} Ar`;
}

function formatDate(date: string | null, language: "mg" | "fr"): string {
  if (!date) return "—";

  return new Intl.DateTimeFormat(language === "mg" ? "mg-MG" : "fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(date));
}

function formatDateTime(date: string | null, language: "mg" | "fr"): string {
  if (!date) return "—";

  return new Intl.DateTimeFormat(language === "mg" ? "mg-MG" : "fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

type MonthlySeriesPoint = { period: string; total: number };

function monthlySeries(data: MonthlySeriesPoint[], language: "mg" | "fr") {
  const valuesByPeriod = new Map(
    data.map(({ period, total }) => [period, total]),
  );

  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    return {
      period,
      label: new Intl.DateTimeFormat(language === "mg" ? "mg-MG" : "fr-FR", { month: "short" })
        .format(date)
        .replace(".", ""),
      total: valuesByPeriod.get(period) ?? 0,
    };
  });
}

function MonthlyBarChart({
  data,
  ariaLabel,
  formatValue,
  formatAxisValue,
}: {
  data: MonthlySeriesPoint[];
  ariaLabel: string;
  formatValue: (value: number) => string;
  formatAxisValue: (value: number) => string;
}) {
  const { t, language } = useLanguage();
  const series = monthlySeries(data, language);
  const max = Math.max(...series.map(({ total }) => total), 1);
  const chartHeight = 142;
  const barWidth = 34;
  const chartWidth = 480;
  const step = chartWidth / series.length;

  return (
    <div className="dashboard-chart-wrap">
      <svg
        className="dashboard-revenue-chart"
        viewBox={`0 0 ${chartWidth} 190`}
        role="img"
        aria-label={t(ariaLabel)}
      >
        {[0, 1, 2, 3].map((line) => {
          const y = 12 + (chartHeight / 3) * line;
          return (
            <g key={line}>
              <line
                x1="0"
                x2={chartWidth}
                y1={y}
                y2={y}
                className="dashboard-chart-gridline"
              />
              <text x="0" y={y - 4} className="dashboard-chart-axis-label">
                {line === 0
                  ? formatAxisValue(max)
                  : line === 3
                    ? formatAxisValue(0)
                    : ""}
              </text>
            </g>
          );
        })}
        {series.map(({ period, label, total }, index) => {
          const height = (total / max) * (chartHeight - 8);
          const x = index * step + (step - barWidth) / 2;
          const y = 12 + chartHeight - height;

          return (
            <g key={period}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(height, 2)}
                rx="6"
                className="dashboard-chart-bar"
              >
                <title>{`${label} : ${formatValue(total)}`}</title>
              </rect>
              <text
                x={x + barWidth / 2}
                y="178"
                textAnchor="middle"
                className="dashboard-chart-month"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RevenueChart({
  revenue,
}: {
  revenue: DashboardOverview["monthly_revenue"];
}) {
  const { language } = useLanguage();
  const formatLocalizedAmount = (value: number) => formatAmount(value, language);

  return (
    <MonthlyBarChart
      data={revenue}
      ariaLabel="Recettes encaissées par mois sur les six derniers mois"
      formatValue={formatLocalizedAmount}
      formatAxisValue={formatLocalizedAmount}
    />
  );
}

const obligationStatusLabels: Record<string, string> = {
  a_payer: "À payer",
  payee: "Payées",
  en_retard: "En retard",
  en_attente: "En attente",
  partiellement_payee: "Partiellement payées",
  soldee: "Soldée",
  exoneree: "Exonérée",
  partiellement_exoneree: "Partiellement exonérée",
  annulee: "Annulée",
};

const obligationStatusColors: Record<string, string> = {
  payee: "#0263e5",
  en_retard: "#ff4438",
  en_attente: "#8f9aab",
  partiellement_payee: "#7d78e8",
};

function ObligationChart({
  statuses,
}: {
  statuses: DashboardOverview["obligation_statuses"];
}) {
  const { t } = useLanguage();
  const entries = Object.entries(statuses).filter(([, count]) => count > 0);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  const circumference = 2 * Math.PI * 46;
  let offset = 0;

  return (
    <div className="dashboard-obligation-chart">
      {total > 0 ? (
        <>
          <svg
            viewBox="0 0 120 120"
            role="img"
            aria-label={`Répartition de ${total} obligations par statut`}
          >
            <circle cx="60" cy="60" r="46" className="dashboard-donut-track" />
            {entries.map(([status, count]) => {
              const length = (count / total) * circumference;
              const segmentOffset = offset;
              offset += length;

              return (
                <circle
                  key={status}
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke={obligationStatusColors[status] ?? "#9aa4b2"}
                  strokeWidth="14"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-segmentOffset}
                  transform="rotate(-90 60 60)"
                >
                  <title>
                    {`${obligationStatusLabels[status] ? t(obligationStatusLabels[status]) : status} : ${count}`}
                  </title>
                </circle>
              );
            })}
            <text x="60" y="57" className="dashboard-donut-total">
              {total}
            </text>
            <text x="60" y="72" className="dashboard-donut-caption">
              {t("obligations")}
            </text>
          </svg>
          <ul className="dashboard-chart-legend">
            {entries.map(([status, count]) => (
              <li key={status}>
                <span
                  className="dashboard-legend-dot"
                  style={{
                    backgroundColor:
                      obligationStatusColors[status] ?? "#9aa4b2",
                  }}
                />
                <span>{obligationStatusLabels[status] ? t(obligationStatusLabels[status]) : status}</span>
                <strong>{count}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="dashboard-empty-state">
          
          {t("Aucune obligation disponible pour votre compte.")}
        </p>
      )}
    </div>
  );
}

const userRoleLabels: Record<string, string> = {
  administrateur: "Administrateur",
  responsable_commune: "Responsable communal",
  "responsable_financière": "Responsable financière",
  agent_collecteur: "Agent collecteur",
  contribuables: "Contribuable",
};

const userRoleColors = ["#0263e5", "#17a673", "#7d78e8", "#ff9f43", "#f04438"];

function AdminDashboardPanels({
  data,
  permissions,
}: {
  data: DashboardOverview["admin_dashboard"];
  permissions: string[];
}) {
  const { language, t } = useLanguage();
  const totalUsers = data?.stats.total_users ?? 0;
  const quickActions = [
    {
      label: "Gestion des utilisateurs",
      description: "Consulter et gérer les comptes",
      path: "/users",
      permission: "users.view",
      icon: UsersRound,
    },
    {
      label: "Gestion des rôles",
      description: "Organiser les rôles de la plateforme",
      path: "/roles",
      permission: "roles.view",
      icon: ShieldCheck,
    },
    {
      label: "Permissions",
      description: "Consulter et gérer les accès",
      path: "/permissions",
      permission: "permissions.view",
      icon: KeyRound,
    },
  ].filter(({ permission }) => permissions.includes(permission));

  return (
    <div className="dashboard-admin-grid">
      <section className="dashboard-panel dashboard-admin-roles-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Utilisateurs")}</span>
            <h2>{t("Répartition par rôle")}</h2>
          </div>
          <UsersRound
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {data?.role_distribution.length ? (
          <ul className="dashboard-admin-role-list">
            {data.role_distribution.map(({ role, total }, index) => {
              const percentage = totalUsers
                ? Math.round((total / totalUsers) * 100)
                : 0;

              return (
                <li key={role}>
                  <div className="dashboard-admin-role-heading">
                    <span>{userRoleLabels[role] ? t(userRoleLabels[role]) : role.replaceAll("_", " ")}</span>
                    <strong>
                      {total.toLocaleString(localeForLanguage(language))} · {percentage}%
                    </strong>
                  </div>
                  <div className="dashboard-admin-role-track">
                    <span
                      style={{
                        width: `${percentage}%`,
                        backgroundColor:
                          userRoleColors[index % userRoleColors.length],
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="dashboard-empty-state">
            {data
              ? t("Aucun utilisateur enregistré.")
              : "Les indicateurs administratifs ne sont pas accessibles."}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-admin-alerts-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Surveillance")}</span>
            <h2>{t("Alertes à suivre")}</h2>
          </div>
          <AlertCircle
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {data ? (
          <ul className="dashboard-admin-alert-list">
            <li className={data.alerts.disabled_accounts > 0 ? "warning" : "clear"}>
              <span className="dashboard-admin-alert-copy">
                <strong>{t("Comptes désactivés")}</strong>
                <span>
                  {data.alerts.disabled_accounts > 0
                    ? t("Des comptes nécessitent une vérification.")
                    : t("Aucun compte désactivé.")}
                </span>
              </span>
              <strong className="dashboard-admin-alert-count">
                {data.alerts.disabled_accounts}
              </strong>
              <Link to="/users" aria-label={t("Consulter les utilisateurs")}>
                
                {t("Consulter")}
              </Link>
            </li>
            {data.alerts.unusual_operations !== null && (
              <li
                className={
                  data.alerts.unusual_operations > 0 ? "warning" : "clear"
                }
              >
                <span className="dashboard-admin-alert-copy">
                  <strong>{t("Opérations inhabituelles")}</strong>
                  <span>
                    {data.alerts.unusual_operations > 0
                      ? t("Contrôles terrain marqués comme anomalie.")
                      : t("Aucune anomalie de contrôle enregistrée.")}
                  </span>
                </span>
                <strong className="dashboard-admin-alert-count">
                  {data.alerts.unusual_operations}
                </strong>
                <Link
                  to="/controles/anomalies"
                  aria-label={t("Consulter les contrôles anormaux")}
                >
                  
                  {t("Consulter")}
                </Link>
              </li>
            )}
          </ul>
        ) : (
          <p className="dashboard-empty-state">
            {t("Les alertes administratives ne sont pas accessibles.")}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-admin-activity-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Journal de la plateforme")}</span>
            <h2>{t("Activités récentes")}</h2>
          </div>
          <Clock3
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {data?.recent_activity.length ? (
          <ul className="dashboard-admin-activity-list">
            {data.recent_activity.map((activity) => (
              <li key={activity.id}>
                <span className="dashboard-admin-activity-marker" />
                <span className="dashboard-admin-activity-copy">
                  <strong>{activity.description}</strong>
                  <span>
                    {activity.actor_name}
                    {activity.actor_role
                      ? ` · ${userRoleLabels[activity.actor_role] ? t(userRoleLabels[activity.actor_role]) : activity.actor_role.replaceAll("_", " ")}`
                      : ""}
                  </span>
                </span>
                <time dateTime={activity.created_at ?? undefined}>
                  {formatDateTime(activity.created_at, language)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty-state">
            
            {t("Aucune activité récente à afficher.")}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-admin-shortcuts-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Administration")}</span>
            <h2>{t("Accès rapides")}</h2>
          </div>
          <ArrowRight
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {quickActions.length > 0 ? (
          <div className="dashboard-admin-shortcuts">
            {quickActions.map(({ label, description, path, icon: Icon }) => (
              <Link className="dashboard-admin-shortcut" key={path} to={path}>
                <span className="dashboard-admin-shortcut-icon">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <span>
                  <strong>{t(label)}</strong>
                  <small>{t(description)}</small>
                </span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="dashboard-empty-state">
            
            {t("Aucun accès rapide n’est disponible pour ce compte.")}
          </p>
        )}
      </section>
    </div>
  );
}

const collectorControlStatusLabels: Record<string, string> = {
  conforme: "Conforme",
  paiement_a_effectuer: "Paiement à effectuer",
  retard: "En retard",
  non_identifie: "Non identifié",
  anomalie: "Anomalie",
  a_suivre: "À suivre",
};

const collectorObligationStatusLabels: Record<string, string> = {
  a_payer: "À payer",
  en_retard: "En retard",
  partiellement_payee: "Partiellement payée",
};

function CollectorDashboardPanels({
  data,
  user,
  payments,
  permissions,
  pendingSyncCount,
  syncQueueError,
}: {
  data: DashboardOverview["collector_dashboard"];
  user: ConnectedUser;
  payments: DashboardOverview["recent_payments"];
  permissions: string[];
  pendingSyncCount: number | null;
  syncQueueError: string;
}) {
  const { language, t } = useLanguage();
  const agentName = [user.prenom, user.nom].filter(Boolean).join(" ");
  const actions = [
    {
      label: "Enregistrer un paiement",
      path: "/paiements",
      permission: "collectes.register",
      icon: Banknote,
    },
    {
      label: "Consulter les obligations",
      path: "/obligations",
      permission: "obligations.view",
      icon: ClipboardList,
    },
    {
      label: "Réaliser un contrôle",
      path: "/controles/create",
      permission: "controles.register",
      icon: ShieldCheck,
    },
    {
      label: "Synchroniser les opérations",
      path: "/sync",
      permission: "offline.sync",
      icon: Clock3,
    },
  ].filter(({ permission }) => permissions.includes(permission));

  return (
    <div className="dashboard-collector-grid">
      <section className="dashboard-panel dashboard-collector-profile-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Agent connecté")}</span>
            <h2>{agentName || t("Agent collecteur")}</h2>
          </div>
          <UserRound
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>
        <p className="dashboard-collector-email">{user.email}</p>

        <div className="dashboard-collector-areas">
          <div>
            <strong>
              <MapPin size={15} aria-hidden="true" />
              
              {t("Zones affectées")}
            </strong>
            {data?.agent.zones.length ? (
              <ul>
                {data.agent.zones.map((zone) => <li key={zone}>{zone}</li>)}
              </ul>
            ) : (
              <span>{t("Aucune zone affectée.")}</span>
            )}
          </div>
          <div>
            <strong>
              <MapPin size={15} aria-hidden="true" />
              {t("Fokontany couverts")}
            </strong>
            {data?.agent.fokontany.length ? (
              <>
                <ul>
                  {data.agent.fokontany.map((fokontany) => (
                    <li key={fokontany}>{fokontany}</li>
                  ))}
                </ul>
                <small>{t("Déduits des dossiers actifs de vos zones.")}</small>
              </>
            ) : (
              <span>{t("Aucun fokontany associé à vos zones.")}</span>
            )}
          </div>
        </div>

        {actions.length > 0 && (
          <nav className="dashboard-collector-actions" aria-label={t("Actions agent")}>
            {actions.map(({ label, path, icon: Icon }) => (
              <Link key={path} to={path}>
                <Icon size={15} aria-hidden="true" />
                {t(label)}
              </Link>
            ))}
          </nav>
        )}
      </section>

      <section className="dashboard-panel dashboard-collector-cash-reconciliation-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Dépôts terrain")}</span>
            <h2>{t("Rapprochement des espèces")}</h2>
          </div>
          <Banknote
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>
        {data?.cash_reconciliation ? (
          <div className="dashboard-collector-cash-reconciliation">
            <div>
              <span>{t("Montant encaissé en cours")}</span>
              <strong>{formatAmount(data.cash_reconciliation.collected, language)}</strong>
            </div>
            <div>
              <span>{t("Montant viré")}</span>
              <strong>{formatAmount(data.cash_reconciliation.transferred, language)}</strong>
            </div>
            <div>
              <span>{t("Reste à virer")}</span>
              <strong>{formatAmount(data.cash_reconciliation.difference, language)}</strong>
            </div>
            <Link to="/paiements">{t("Enregistrer un virement")}</Link>
          </div>
        ) : (
          <p className="dashboard-empty-state">
            
            {t("Les informations de rapprochement ne sont pas disponibles.")}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-collector-obligations-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Suivi des contribuables")}</span>
            <h2>{t("Obligations avec solde restant")}</h2>
          </div>
          <Banknote
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {data?.due_obligations.length ? (
          <ul className="dashboard-collector-obligation-list">
            {data.due_obligations.map((obligation) => (
              <li key={obligation.id}>
                <span className="dashboard-collector-list-copy">
                  <strong>{obligation.taxpayer || t("Contribuable")}</strong>
                  <span>
                    {obligation.reference || t("Sans référence")}
                    {obligation.tax ? ` · ${obligation.tax}` : ""}
                  </span>
                  <small>
                    
                    {t("Échéance :")} {formatDate(obligation.due_date, language)}
                    {" · "}
                    {collectorObligationStatusLabels[obligation.status]
                      ? t(collectorObligationStatusLabels[obligation.status])
                      : obligation.status.replaceAll("_", " ")}
                  </small>
                </span>
                <strong className="dashboard-collector-due-amount">
                  {formatAmount(obligation.remaining_amount, language)}
                </strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty-state">
            {data
              ? t("Aucune obligation avec solde restant dans vos zones.")
              : "Les obligations ne sont pas disponibles."}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-collector-todo-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Contrôles terrain")}</span>
            <h2>{t("À contrôler aujourd’hui")}</h2>
          </div>
          <ClipboardList
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>
        <p className="dashboard-collector-panel-description">
          
          {t("Contribuables actifs de vos zones sans contrôle effectué par vous aujourd’hui.")}
        </p>

        {data?.controls_to_do.length ? (
          <ul className="dashboard-collector-control-list">
            {data.controls_to_do.map((taxpayer) => (
              <li key={taxpayer.id}>
                <span className="dashboard-collector-list-copy">
                  <strong>{taxpayer.name}</strong>
                  <span>{taxpayer.reference || t("Sans référence")}</span>
                  <small>
                    {[taxpayer.zone, taxpayer.fokontany].filter(Boolean).join(" · ") ||
                      t("Zone non renseignée")}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty-state">
            {data
              ? t("Aucun contribuable restant à contrôler aujourd’hui.")
              : t("La liste des contrôles n’est pas disponible.")}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-collector-controls-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Résultats")}</span>
            <h2>{t("Contrôles effectués")}</h2>
          </div>
          <ShieldCheck
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {data?.recent_controls.length ? (
          <ul className="dashboard-collector-control-list">
            {data.recent_controls.map((control) => (
              <li key={control.id}>
                <span className="dashboard-collector-list-copy">
                  <strong>{control.taxpayer || t("Contribuable")}</strong>
                  <span>
                    {control.reference || t("Sans référence")}
                    {" · "}
                    {formatDateTime(control.effectue_at, language)}
                  </span>
                  <small>
                    {control.observation ||
                      [control.zone, control.fokontany].filter(Boolean).join(" · ") ||
                      t("Aucune observation")}
                  </small>
                </span>
                <span
                  className={`dashboard-collector-control-status ${control.status}`}
                >
                  {collectorControlStatusLabels[control.status]
                    ? t(collectorControlStatusLabels[control.status])
                    : control.status.replaceAll("_", " ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty-state">
            
            {t("Aucun contrôle récent à afficher.")}
          </p>
        )}
      </section>

      <section className="dashboard-panel dashboard-collector-payments-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Historique")}</span>
            <h2>{t("Dernières collectes")}</h2>
          </div>
          <Wallet
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>

        {payments.length ? (
          <div className="dashboard-table-scroll">
            <table className="dashboard-payments-table">
              <thead>
                <tr>
                  <th>{t("Contribuable")}</th>
                  <th>{t("Taxe")}</th>
                  <th>{t("Date")}</th>
                  <th>{t("Montant")}</th>
                  <th>{t("Mode")}</th>
                  <th>{t("Statut")}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.taxpayer || t("Contribuable")}</td>
                    <td>{payment.tax || "—"}</td>
                    <td>{formatDateTime(payment.created_at, language)}</td>
                    <td className="dashboard-payment-amount">
                      {formatAmount(payment.amount, language)}
                    </td>
                    <td>{payment.moyen === "especes" ? t("Espèces") : payment.operator || "Mobile Money"}</td>
                    <td>{payment.status.replaceAll("_", " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dashboard-empty-state">{t("Aucune collecte récente.")}</p>
        )}
      </section>

      <section className="dashboard-panel dashboard-collector-sync-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="dashboard-panel-kicker">{t("Mode hors connexion")}</span>
            <h2>{t("Synchronisation")}</h2>
          </div>
          <Clock3
            size={18}
            className="dashboard-heading-icon"
            aria-hidden="true"
          />
        </div>
        <p className="dashboard-collector-sync-count">
          <strong>
            {pendingSyncCount === null ? "—" : pendingSyncCount.toLocaleString(localeForLanguage(language))}
          </strong>
          
          {t("opération(s) en attente sur cet appareil")}
        </p>
        {syncQueueError && (
          <p className="dashboard-collector-sync-error" role="alert">
            {syncQueueError}
          </p>
        )}
        <p className="dashboard-collector-last-sync">
          
          {t("Dernière synchronisation :")}{" "}
          <strong>
            {formatDateTime(data?.last_sync_at ?? null, language) === "—"
              ? t("Aucune opération synchronisée")
              : formatDateTime(data?.last_sync_at ?? null, language)}
          </strong>
        </p>
        {permissions.includes("offline.sync") && (
          <Link className="dashboard-collector-sync-link" to="/sync">
            
            {t("Ouvrir la synchronisation")}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
      </section>
    </div>
  );
}

const financialObligationStatusLabels: Record<string, string> = {
  a_payer: "À payer",
  en_retard: "En retard",
  partiellement_payee: "Partiellement payée",
};

function paymentStatusLabel(status: string, t: (message: string) => string): string {
  if (status === "succes") return t("Confirmé");
  if (status === "pending") return t("En attente");
  if (status === "echec") return t("Échoué");
  return status.replaceAll("_", " ");
}

const financialChartColors = [
  "#1769e0",
  "#18a879",
  "#f0a52b",
  "#8b5cf6",
  "#ef6b5b",
  "#08a6b5",
  "#d946a7",
  "#64748b",
];

function FinancialDashboardPanels({
  data,
  payments,
  monthlyRevenue,
  permissions,
}: {
  data: DashboardOverview["financial_dashboard"];
  payments: DashboardOverview["recent_payments"];
  monthlyRevenue: DashboardOverview["monthly_revenue"];
  permissions: string[];
}) {
  const { language, t } = useLanguage();
  if (!data) return null;

  const canViewPayments = permissions.includes("paiements.view");
  const canViewObligations = permissions.includes("obligations.view");
  const canViewExonerations = permissions.includes("exonerations.view");
  const canValidatePayments =
    permissions.includes("paiements.verify") ||
    permissions.includes("transactions.verify");
  const paymentBreakdownTotal = data.payment_breakdown.reduce(
    (total, item) => total + item.total,
    0,
  );
  const pieCircumference = 2 * Math.PI * 38;
  let pieOffset = 0;
  const pieSegments = data.payment_breakdown.map((item, index) => {
    const length =
      paymentBreakdownTotal > 0
        ? (item.total / paymentBreakdownTotal) * pieCircumference
        : 0;
    const segment = {
      ...item,
      color: financialChartColors[index % financialChartColors.length],
      length,
      offset: pieOffset,
      percentage:
        paymentBreakdownTotal > 0
          ? (item.total / paymentBreakdownTotal) * 100
          : 0,
    };
    pieOffset += length;

    return segment;
  });

  return (
    <div className="dashboard-financial-grid">
      {canViewPayments && (
        <section className="dashboard-panel dashboard-financial-revenue-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{t("Recettes encaissées")}</span>
              <h2>{t("Suivi des recettes")}</h2>
            </div>
            <TrendingUp
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          <div className="dashboard-financial-periods">
            {[
              { label: "Aujourd’hui", amount: data.revenue_periods.daily },
              { label: "Ce mois", amount: data.revenue_periods.monthly },
              { label: "Cette année", amount: data.revenue_periods.annual },
            ].map(({ label, amount }) => (
              <div key={label}>
                <span>{t(label)}</span>
                <strong>{amount === null ? "—" : formatAmount(amount, language)}</strong>
              </div>
            ))}
          </div>

          {monthlyRevenue.length > 0 ? (
            <RevenueChart revenue={monthlyRevenue} />
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucune recette confirmée sur les six derniers mois.")}
            </p>
          )}
        </section>
      )}

      {canViewPayments && permissions.includes("taxes.view") && (
        <section className="dashboard-panel dashboard-financial-breakdown-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{t("Répartition")}</span>
              <h2>{t("Paiements par taxe et redevance")}</h2>
            </div>
            <Banknote
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          {data.payment_breakdown.length ? (
            <div className="dashboard-financial-pie-content">
              <svg
                className="dashboard-financial-pie-chart"
                viewBox="0 0 100 100"
                role="img"
                aria-label={t("Répartition des paiements confirmés par taxe et redevance")}
              >
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="#edf1f6"
                  strokeWidth="16"
                />
                {pieSegments.map((segment) => (
                  <circle
                    key={`${segment.nature}-${segment.tax}`}
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke={segment.color}
                    strokeWidth="16"
                    strokeDasharray={`${segment.length} ${pieCircumference}`}
                    strokeDashoffset={-segment.offset}
                    transform="rotate(-90 50 50)"
                  >
                    <title>
                      {`${segment.tax} : ${formatAmount(segment.total, language)} (${segment.percentage.toFixed(1)} %)`}
                    </title>
                  </circle>
                ))}
                <text
                  x="50"
                  y="48"
                  textAnchor="middle"
                  className="dashboard-financial-pie-total"
                >
                  {formatAmount(paymentBreakdownTotal, language)}
                </text>
                <text
                  x="50"
                  y="57"
                  textAnchor="middle"
                  className="dashboard-financial-pie-caption"
                >
                  
                  {t("Confirmés")}
                </text>
              </svg>

              <ul className="dashboard-financial-pie-legend">
                {pieSegments.map((segment) => (
                  <li key={`${segment.nature}-${segment.tax}`}>
                    <span
                      className="dashboard-financial-pie-swatch"
                      style={{ backgroundColor: segment.color }}
                      aria-hidden="true"
                    />
                    <span className="dashboard-financial-pie-copy">
                      <strong>{segment.tax}</strong>
                      <small>
                        {segment.nature === "redevance" ? t("Redevance") : t("Taxe")}
                        {" · "}
                        {segment.percentage.toLocaleString(localeForLanguage(language), {
                          maximumFractionDigits: 1,
                        })}
                        %
                      </small>
                    </span>
                    <strong className="dashboard-financial-amount">
                      {formatAmount(segment.total, language)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucun paiement confirmé à répartir.")}
            </p>
          )}
        </section>
      )}

      {canViewPayments && (
        <section className="dashboard-panel dashboard-financial-payments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{t("Activité récente")}</span>
              <h2>{t("Derniers paiements enregistrés")}</h2>
            </div>
            <Wallet
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          {payments.length ? (
            <div className="dashboard-table-scroll">
              <table className="dashboard-payments-table">
                <thead>
                  <tr>
                    <th>{t("Contribuable")}</th>
                    <th>{t("Taxe")}</th>
                    <th>{t("Date")}</th>
                    <th>{t("Montant")}</th>
                    <th>{t("Statut")}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>{payment.taxpayer || t("Contribuable")}</td>
                      <td>{payment.tax || "—"}</td>
                      <td>{formatDateTime(payment.created_at, language)}</td>
                      <td className="dashboard-payment-amount">
                        {formatAmount(payment.amount, language)}
                      </td>
                      <td>{paymentStatusLabel(payment.status, t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucun paiement enregistré récemment.")}
            </p>
          )}
        </section>
      )}

      {canValidatePayments && (
        <section className="dashboard-panel dashboard-financial-pending-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{t("Validation requise")}</span>
              <h2>{t("Paiements en attente")}</h2>
            </div>
            <Clock3
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          {data.pending_payments.length ? (
            <ul className="dashboard-financial-list">
              {data.pending_payments.map((payment) => (
                <li key={payment.id}>
                  <span className="dashboard-financial-copy">
                    <strong>{payment.taxpayer || t("Contribuable")}</strong>
                    <small>
                      {payment.tax || t("Taxe non précisée")}
                      {" · "}
                      {payment.reference || t("Référence indisponible")}
                      {payment.operator ? ` · ${payment.operator}` : ""}
                    </small>
                    <small>
                      {payment.moyen === "especes"
                        ? payment.virement_effectue_at
                          ? `Virement déclaré · Réf. ${payment.virement_reference || "indisponible"}`
                          : "En attente du virement avant 20 h"
                        : payment.callback_received
                          ? t("Confirmation reçue, validation en attente")
                          : "En attente de confirmation"}
                    </small>
                  </span>
                  <strong className="dashboard-financial-amount">
                    {formatAmount(payment.amount, language)}
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucun paiement en attente de validation.")}
            </p>
          )}
          <Link className="dashboard-financial-link" to="/paiements">
            
            {t("Ouvrir les paiements")}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>
      )}

      {canViewObligations && (
        <>
          <section className="dashboard-panel dashboard-financial-obligations-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-panel-kicker">{t("Reste à recouvrer")}</span>
                <h2>{t("Obligations impayées et en retard")}</h2>
              </div>
              <ClipboardList
                size={18}
                className="dashboard-heading-icon"
                aria-hidden="true"
              />
            </div>

            {data.unpaid_obligations.length ? (
              <ul className="dashboard-financial-list">
                {data.unpaid_obligations.map((obligation) => (
                  <li key={obligation.id}>
                    <span className="dashboard-financial-copy">
                      <strong>{obligation.taxpayer || t("Contribuable")}</strong>
                      <small>
                        {obligation.reference || t("Sans référence")}
                        {obligation.tax ? ` · ${obligation.tax}` : ""}
                        {" · "}
                        {formatDate(obligation.due_date, language)}
                      </small>
                      <span className={`dashboard-financial-status ${obligation.status}`}>
                        {financialObligationStatusLabels[obligation.status]
                          ? t(financialObligationStatusLabels[obligation.status])
                          : obligation.status.replaceAll("_", " ")}
                      </span>
                    </span>
                    <strong className="dashboard-financial-amount">
                      {formatAmount(obligation.remaining_amount, language)}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dashboard-empty-state">
                
                {t("Aucune obligation avec un solde impayé.")}
              </p>
            )}
          </section>

          <section className="dashboard-panel dashboard-financial-partial-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-panel-kicker">{t("Soldes restants")}</span>
                <h2>{t("Paiements partiels")}</h2>
              </div>
              <Banknote
                size={18}
                className="dashboard-heading-icon"
                aria-hidden="true"
              />
            </div>

            {data.partial_obligations.length ? (
              <ul className="dashboard-financial-list">
                {data.partial_obligations.map((obligation) => (
                  <li key={obligation.id}>
                    <span className="dashboard-financial-copy">
                      <strong>{obligation.taxpayer || t("Contribuable")}</strong>
                      <small>
                        {obligation.tax || t("Taxe non précisée")}
                        {" · "}
                        
                        {t("Échéance :")} {formatDate(obligation.due_date, language)}
                      </small>
                    </span>
                    <strong className="dashboard-financial-amount">
                      {formatAmount(obligation.remaining_amount, language)}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dashboard-empty-state">
                
                {t("Aucun solde issu d’un paiement partiel.")}
              </p>
            )}
          </section>
        </>
      )}

      {canViewExonerations && (
        <section className="dashboard-panel dashboard-financial-exonerations-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{t("Livre comptable")}</span>
              <h2>{t("Exonérations enregistrées")}</h2>
            </div>
            <FileText
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          <p className="dashboard-financial-exoneration-summary">
            {data.exonerations.total === null
              ? "—"
              : data.exonerations.total.toLocaleString(localeForLanguage(language))}{" "}
            {t("enregistrement(s) ·")}{" "}
            {data.exonerations.total_amount === null
              ? "—"
              : formatAmount(data.exonerations.total_amount, language)}
          </p>
          {data.exonerations.recent.length ? (
            <ul className="dashboard-financial-list">
              {data.exonerations.recent.map((exoneration) => (
                <li key={exoneration.id}>
                  <span className="dashboard-financial-copy">
                    <strong>{exoneration.taxpayer || t("Contribuable")}</strong>
                    <small>
                      {exoneration.tax || t("Taxe non précisée")}
                      {" · "}
                      {formatDateTime(exoneration.registered_at, language)}
                    </small>
                  </span>
                  <strong className="dashboard-financial-amount">
                    {formatAmount(exoneration.amount, language)}
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucune exonération inscrite au livre comptable.")}
            </p>
          )}
        </section>
      )}

      {(data.alerts.unconfirmed_payments !== null ||
        data.alerts.duplicate_references !== null) && (
        <section className="dashboard-panel dashboard-financial-alerts-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{t("Surveillance")}</span>
              <h2>{t("Alertes de paiement")}</h2>
            </div>
            <AlertCircle
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>
          <ul className="dashboard-financial-alert-list">
            {data.alerts.unconfirmed_payments !== null && (
              <li className={data.alerts.unconfirmed_payments > 0 ? "warning" : "clear"}>
                <span>
                  <strong>{t("Paiements non confirmés")}</strong>
                  <small>{t("En attente de retour ou de validation.")}</small>
                </span>
                <b>{data.alerts.unconfirmed_payments.toLocaleString(localeForLanguage(language))}</b>
              </li>
            )}
            {data.alerts.duplicate_references !== null && (
              <li className={data.alerts.duplicate_references > 0 ? "warning" : "clear"}>
                <span>
                  <strong>{t("Références de transaction en double")}</strong>
                  <small>{t("Références externes répétées détectées.")}</small>
                </span>
                <b>{data.alerts.duplicate_references.toLocaleString(localeForLanguage(language))}</b>
              </li>
            )}
          </ul>
        </section>
      )}
    </div>
  );
}

/* =========================================================
   TYPES
   ========================================================= */

interface ContribuableType {
  id: number;
  nom: string;
  description?: string | null;
}

interface Fokontany {
  id: number;
  nom: string;
}

interface Zone {
  id: number;
  nom: string;
}

interface Marche {
  id: number;
  nom: string;
}

interface ContribuableProfile {
  id: number;
  user_id: number;

  reference: string;

  raison_sociale?: string | null;
  cin?: string | null;
  nif?: string | null;
  stat?: string | null;
  telephone?: string | null;
  adresse?: string | null;

  fokontany_id?: number | null;
  contribuables_type_id?: number | null;
  zone_id?: number | null;
  marche_id?: number | null;

  activite?: string | null;
  emplacement?: string | null;
  date_inscription?: string | null;
  statut?: string | null;

  /* Relations Laravel */
  contribuableType?: ContribuableType | null;
  contribuable_type?: ContribuableType | null;

  fokontany?: Fokontany | null;
  zone?: Zone | null;
  marche?: Marche | null;
}

interface ConnectedUser {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  is_active?: boolean;

  contribuable?: ContribuableProfile | null;
}

interface ContributorObligation {
  id: number;
  taxe_id: number;
  statut: string;
  montant_du: number | string;
  montant_paye: number | string;
  montant_exonere?: number | string | null;
  taxe?: {
    id: number;
    libelle: string;
  } | null;
}

interface ContributorQrCode {
  code: string;
  is_active: boolean;
}

/* =========================================================
   RÉPONSE API /api/me/contribuable
   ========================================================= */

interface MyProfileResponse {
  user?: ConnectedUser | null;
  contribuable?: ContribuableProfile | null;
  has_profile?: boolean;
}

function ContributorBadge({
  user,
  profile,
  obligations,
  qrCode,
  loading,
  error,
}: {
  user: ConnectedUser;
  profile: ContribuableProfile | null;
  obligations: ContributorObligation[];
  qrCode: ContributorQrCode | null;
  loading: boolean;
  error: string;
}) {
  const { t, language } = useLanguage();
  const groupedObligations = new Map<
    number,
    { label: string; amountDue: number; remainingAmount: number }
  >();

  obligations
    .filter((obligation) => obligation.statut !== "annulee")
    .forEach((obligation) => {
      const amountDue = Number(obligation.montant_du);
      const remainingAmount = Math.max(
        0,
        amountDue -
          Number(obligation.montant_paye) -
          Number(obligation.montant_exonere ?? 0),
      );
      const current = groupedObligations.get(obligation.taxe_id) ?? {
        label: obligation.taxe?.libelle ?? "Taxe sans nom",
        amountDue: 0,
        remainingAmount: 0,
      };

      current.amountDue += amountDue;
      current.remainingAmount += remainingAmount;
      groupedObligations.set(obligation.taxe_id, current);
    });

  const totalAmountDue = Array.from(groupedObligations.values()).reduce(
    (total, obligation) => total + obligation.amountDue,
    0,
  );
  const totalRemainingAmount = Array.from(groupedObligations.values()).reduce(
    (total, obligation) => total + obligation.remainingAmount,
    0,
  );
  const publicQrUrl = qrCode
    ? `${window.location.origin}/qr-public/${encodeURIComponent(qrCode.code)}`
    : "";

  return (
    <section
      className="dashboard-panel dashboard-contributor-badge-panel"
      aria-label={t("Badge contribuable")}
    >
      <div className="dashboard-contributor-badge-heading">
        <div>
          <span className="dashboard-panel-kicker">{t("Carte contribuable")}</span>
          <h2>{t("Mon badge fiscal")}</h2>
        </div>
        <IdCard size={22} aria-hidden="true" />
      </div>

      <div className="dashboard-contributor-badge-content">
        <article className="dashboard-contributor-identity">
          <h3>
            {[user.prenom, user.nom].filter(Boolean).join(" ") || t("Contribuable")}
          </h3>
          <dl>
            <div>
              <dt>{t("Référence")}</dt>
              <dd>{profile?.reference || "—"}</dd>
            </div>
            <div>
              <dt>{t("Nom")}</dt>
              <dd>{user.nom || "—"}</dd>
            </div>
            <div>
              <dt>{t("Prénom")}</dt>
              <dd>{user.prenom || "—"}</dd>
            </div>
            
          </dl>
        </article>

        {loading ? (
          <p className="dashboard-contributor-badge-message">
            
            {t("Chargement des obligations et du QR code…")}
          </p>
        ) : error ? (
          <p className="dashboard-contributor-badge-error" role="alert">
            {error}
          </p>
        ) : (
          <>
            <div className="dashboard-contributor-qr">
              {qrCode ? (
                <QRCodeSVG
                  value={publicQrUrl}
                  size={156}
                  level="M"
                  includeMargin
                />
              ) : (
                <div className="dashboard-contributor-qr-empty">
                  
                  {t("QR code non généré")}
                </div>
              )}
              <span>{qrCode ? t("QR code actif") : t("Aucun QR actif")}</span>
            </div>

            <div className="dashboard-contributor-obligations">
              <div className="dashboard-contributor-obligations-heading">
                <h3>{t("Taxes et obligations")}</h3>
                <div>
                  <span>{t("Montant total")}</span>
                  <strong>{formatAmount(totalAmountDue, language)}</strong>
                  <small>{t("Reste à payer :")} {formatAmount(totalRemainingAmount, language)}</small>
                </div>
              </div>

              {groupedObligations.size > 0 ? (
                <ul>
                  {Array.from(groupedObligations.entries()).map(
                    ([taxId, obligation]) => (
                      <li key={taxId}>
                        <strong>{obligation.label}</strong>
                        <span>{formatAmount(obligation.amountDue, language)}</span>
                        <small>
                          {t("Reste :")} {formatAmount(obligation.remainingAmount, language)}
                        </small>
                      </li>
                    ),
                  )}
                </ul>
              ) : (
                <p>{t("Aucune taxe ou obligation enregistrée.")}</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   COMPOSANT
   ========================================================= */

function Dashboard() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const { user: sessionUser, permissions: sessionPermissions } =
    useOutletContext<{ user: ConnectedUser; permissions: string[] }>();

  /* =======================================================
     ÉTATS
     ======================================================= */

  const [activePage, setActivePage] = useState("dashboard");

  const permissions = sessionPermissions;

  const [user, setUser] = useState<ConnectedUser | null>(sessionUser);

  const [contribuable, setContribuable] = useState<ContribuableProfile | null>(
    null,
  );

  const [loadingContribuable, setLoadingContribuable] = useState(
    sessionUser.role === "contribuables",
  );

  const [badgeObligations, setBadgeObligations] = useState<
    ContributorObligation[]
  >([]);
  const [badgeQrCode, setBadgeQrCode] = useState<ContributorQrCode | null>(
    null,
  );
  const [loadingBadge, setLoadingBadge] = useState(
    sessionUser.role === "contribuables",
  );
  const [badgeError, setBadgeError] = useState("");

  const [error, setError] = useState("");
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(
    sessionUser.role !== "contribuables",
  );
  const [overviewError, setOverviewError] = useState("");
  const [pendingSyncCount, setPendingSyncCount] = useState<number | null>(null);
  const [syncQueueError, setSyncQueueError] = useState("");

  useEffect(() => {
    if (sessionUser.role === "contribuables") return;

    let mounted = true;

    const fetchOverview = async () => {
      try {
        const response = await api.get<DashboardOverview>(
          "/api/dashboard/overview",
          { withCredentials: true },
        );

        if (mounted) {
          setOverview(response.data);
        }
      } catch (requestError) {
        console.error(
          "Erreur lors du chargement du tableau de bord :",
          requestError,
        );
        if (mounted) {
          setOverviewError(
            "Impossible de charger les indicateurs du tableau de bord.",
          );
        }
      } finally {
        if (mounted) {
          setLoadingOverview(false);
        }
      }
    };

    void fetchOverview();

    return () => {
      mounted = false;
    };
  }, [sessionUser.role]);

  useEffect(() => {
    if (sessionUser.role !== "contribuables") return;

    let active = true;
    const fetchBadgeData = async () => {
      try {
        const [obligationsResponse, qrCodesResponse] = await Promise.all([
          api.get<ContributorObligation[]>("/api/obligations", {
            withCredentials: true,
          }),
          api.get<ContributorQrCode[]>("/api/qr-codes", {
            withCredentials: true,
          }),
        ]);

        if (
          !Array.isArray(obligationsResponse.data) ||
          !Array.isArray(qrCodesResponse.data)
        ) {
          throw new Error(t("Réponse invalide lors du chargement du badge."));
        }

        if (active) {
          setBadgeObligations(obligationsResponse.data);
          setBadgeQrCode(
            qrCodesResponse.data.find((item) => item.is_active) ?? null,
          );
          setBadgeError("");
        }
      } catch (requestError) {
        console.error("Erreur lors du chargement du badge contribuable :", requestError);
        if (active) {
          setBadgeError(
            "Impossible de charger les obligations ou le QR code.",
          );
        }
      } finally {
        if (active) setLoadingBadge(false);
      }
    };

    void fetchBadgeData();

    return () => {
      active = false;
    };
  }, [sessionUser.role]);

  useEffect(() => {
    if (sessionUser.role !== "agent_collecteur") return;

    let active = true;
    const refreshQueueCount = async () => {
      try {
        const queue = await readQueue();
        if (active) {
          setPendingSyncCount(queue.length);
          setSyncQueueError("");
        }
      } catch (caughtError) {
        console.error("Erreur lors de la lecture des contrôles en attente :", caughtError);
        if (active) {
          setPendingSyncCount(null);
          setSyncQueueError(
            caughtError instanceof Error
              ? caughtError.message
              : "Impossible de lire la file de synchronisation.",
          );
        }
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshQueueCount();
      }
    };

    void refreshQueueCount();
    window.addEventListener("focus", refreshQueueCount);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      active = false;
      window.removeEventListener("focus", refreshQueueCount);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [sessionUser.role]);

  /* =======================================================
     RÉCUPÉRATION DU PROFIL CONTRIBUABLE CONNECTÉ
     ======================================================= */

  const fetchMyContribuableProfile = useCallback(async () => {
    try {
      const response = await api.get<MyProfileResponse>(
        "/api/me/contribuable",
        {
          withCredentials: true,
        },
      );

      console.log("Profil contribuable connecté :", response.data);

      /*
       * Le backend retourne :
       *
       * {
       *   user: {...},
       *   contribuable: {...},
       *   has_profile: true
       * }
       *
       * On récupère le contribuable directement.
       */
      const profile =
        response.data?.contribuable ??
        response.data?.user?.contribuable ??
        null;

      setContribuable(profile);

      /*
       * Si /api/me/contribuable retourne également
       * un utilisateur avec ses relations, on peut
       * synchroniser l'utilisateur local.
       */
      if (response.data?.user) {
        setUser((currentUser) => ({
          ...(currentUser || {}),
          ...response.data!.user!,
          contribuable: profile,
        }));
      }
    } catch (error: any) {
      console.error(
        "Erreur lors de la récupération du profil contribuable :",
        error,
      );

      /*
       * Si l'utilisateur est bien authentifié mais
       * n'a pas encore de profil contribuable,
       * on ne considère pas cela comme une erreur.
       */
      if (error.response?.status === 404) {
        setContribuable(null);
        return;
      }

      /*
       * Si l'API indique que l'utilisateur n'est pas
       * authentifié, retour au login.
       */
      if (error.response?.status === 401) {
        navigate("/login", {
          replace: true,
        });

        return;
      }

      setError(
        error.response?.data?.message ||
          t("Impossible de récupérer le profil contribuable."),
      );
    } finally {
      setLoadingContribuable(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (sessionUser.role === "contribuables") {
      void fetchMyContribuableProfile();
    }
  }, [fetchMyContribuableProfile, sessionUser.role]);

  /* =======================================================
     VÉRIFICATION PERMISSION
     ======================================================= */

  const hasPermission = (permission: string): boolean => {
    return permissions.includes(permission);
  };

  /* =======================================================
     TITRE DE PAGE
     ======================================================= */

  const getPageTitle = (): string => {
    switch (activePage) {
      case "dashboard":
        return "Tableau de bord";

      case "users":
        return "Gestion des utilisateurs";

      case "roles":
        return "Rôles & Permissions";

      case "contribuable":
        return "Contribuables";

      case "taxes":
        return "Taxes & redevances";

      case "periodicites":
        return "Périodicités";

      case "affectations":
        return "Affectations";

      case "obligations":
        return "Obligations";

      case "paiements":
        return "Paiements";

      case "transactions":
        return "Transactions";

      case "recus":
        return "Reçus";

      case "agents":
        return "Agents";

      case "zones":
        return "Zones & marchés";

      case "marches":
        return "Gestion des marchés";

      case "contribuables-types":
        return "Types de contribuables";

      case "controles":
        return "Contrôles terrain";

      case "notifications":
        return "Notifications";

      case "rapports":
        return "Rapports & exports";

      case "audit":
        return "Audit";

      case "sync":
        return "Synchronisation";

      default:
        return "Tableau de bord";
    }
  };

  /* =======================================================
     SI UTILISATEUR ABSENT
     ======================================================= */

  if (!user) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-error">
          <AlertCircle size={20} aria-hidden="true" />

          <span>{t("Utilisateur non authentifié.")}</span>
        </div>
      </div>
    );
  }

  /* =======================================================
     RÔLE ACTUEL
     ======================================================= */

  const isContribuable = user.role === "contribuables";
  const isCollector = user.role === "agent_collecteur";
  const isAdmin = user.role === "administrateur";
  const isFinancialManager = user.role === "responsable_financière";
  const dashboardMetrics: DashboardMetric[] = overview
    ? isAdmin && overview.admin_dashboard
      ? [
          {
            label: "Nombre total d’utilisateurs",
            value: overview.admin_dashboard.stats.total_users.toLocaleString(localeForLanguage(language)),
            detail: null,
            icon: UsersRound,
          },
          {
            label: "Comptes actifs",
            value: overview.admin_dashboard.stats.active_users.toLocaleString(localeForLanguage(language)),
            detail: null,
            icon: ShieldCheck,
          },
          {
            label: "Nombre de contribuables",
            value: overview.admin_dashboard.stats.taxpayers.toLocaleString(localeForLanguage(language)),
            detail: null,
            icon: Building2,
          },
          {
            label: "Agents collecteurs",
            value: overview.admin_dashboard.stats.collectors.toLocaleString(localeForLanguage(language)),
            detail: null,
            icon: UserRound,
          },
        ]
      : isCollector
        ? [
            {
              label: "Collectes du jour",
              value:
                overview.collector_dashboard?.stats.today_collections?.toLocaleString(localeForLanguage(language)) ??
                "—",
              detail: null,
              icon: ClipboardList,
            },
            {
              label: "Montant collecté",
              value:
                overview.collector_dashboard?.stats.today_amount === null ||
                overview.collector_dashboard?.stats.today_amount === undefined
                  ? "—"
                  : formatAmount(overview.collector_dashboard.stats.today_amount, language),
              detail: t("Aujourd’hui"),
              icon: Banknote,
            },
            {
              label: "Contribuables contrôlés",
              value:
                overview.collector_dashboard?.stats.controlled_taxpayers?.toLocaleString(localeForLanguage(language)) ??
                "—",
              detail: t("Aujourd’hui"),
              icon: UsersRound,
            },
            {
              label: "Opérations à synchroniser",
              value:
                pendingSyncCount === null
                  ? "—"
                  : pendingSyncCount.toLocaleString(localeForLanguage(language)),
              detail: syncQueueError ? t("File locale indisponible") : t("Sur cet appareil"),
              icon: Clock3,
            },
          ]
        : isFinancialManager && overview.financial_dashboard
          ? [
              {
                label: "Total encaissé",
                value:
                  overview.financial_dashboard.stats.total_collected === null
                    ? "—"
                    : formatAmount(overview.financial_dashboard.stats.total_collected, language),
                detail: t("Paiements confirmés"),
                icon: Wallet,
              },
              {
                label: "Total impayé",
                value:
                  overview.financial_dashboard.stats.total_unpaid === null
                    ? "—"
                    : formatAmount(overview.financial_dashboard.stats.total_unpaid, language),
                detail: t("Soldes restant dus"),
                icon: Banknote,
              },
              {
                label: "Paiements enregistrés",
                value:
                  overview.financial_dashboard.stats.registered_payments?.toLocaleString(localeForLanguage(language)) ??
                  "—",
                detail: t("Confirmés"),
                icon: CheckCircle2,
              },
              {
                label: "Obligations en retard",
                value:
                  overview.financial_dashboard.stats.overdue_obligations?.toLocaleString(localeForLanguage(language)) ??
                  "—",
                detail: t("Avec un solde restant"),
                icon: Clock3,
              },
            ]
        : [
            {
              label: "Recettes du mois",
              value:
                overview.stats.month_revenue === null
                  ? null
                  : formatAmount(overview.stats.month_revenue, language),
              detail: null,
              icon: Wallet,
            },
            {
              label: "Contribuables",
              value: overview.stats.taxpayers?.toLocaleString(localeForLanguage(language)) ?? null,
              detail: null,
              icon: UsersRound,
            },
            {
              label: "Obligations fiscales",
              value: overview.stats.obligations?.toLocaleString(localeForLanguage(language)) ?? null,
              detail:
                overview.stats.late_obligations === null
                  ? null
                  : `${overview.stats.late_obligations.toLocaleString(localeForLanguage(language))} ${t("en retard")}`,
              icon: ClipboardList,
            },
            {
              label: "Agents actifs",
              value: overview.stats.active_agents?.toLocaleString(localeForLanguage(language)) ?? null,
              detail: null,
              icon: UserRound,
            },
          ].filter((metric) => metric.value !== null)
    : [];

  /* =======================================================
     DASHBOARD
     ======================================================= */

  return (
    <div className="dashboard-page">
      {/* ===================================================
          MESSAGE D'ERREUR
      =================================================== */}

      {error && (
        <div className="dashboard-error">
          <AlertCircle size={20} aria-hidden="true" />

          <span>{error}</span>
        </div>
      )}

      {/* ===================================================
          PAGE DASHBOARD
      =================================================== */}

      {activePage === "dashboard" && (
        <>
          {overviewError && (
            <div className="dashboard-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{overviewError}</span>
            </div>
          )}

<section
  className="dashboard-analytics"
  aria-label={isContribuable ? t("Badge contribuable") : t("Indicateurs communaux")}
>
  {!isContribuable && (
  <div className="dashboard-metrics">
    {loadingOverview
      ? Array.from({ length: 4 }, (_, index) => (
          <div
            className="dashboard-metric-card dashboard-metric-skeleton"
            key={index}
          />
        ))
      : dashboardMetrics.map(
          ({ label, value, detail }: DashboardMetric, index) => {
            const cardTypes = [
              "featured",
              "contribuable",
              "fiscal",
              "agent",
            ];

            const cardType = cardTypes[index] || "featured";

            return (
              <article
                className={`dashboard-metric-card ${cardType}`}
                key={label}
              >
                <div className="dashboard-metric-copy">
                  <span className="dashboard-metric-label">
                    {t(label)}
                  </span>

                  <strong className="dashboard-metric-value">
                    {value}
                  </strong>

                  {detail && (
                    <span className="dashboard-metric-detail">
                      {detail}
                    </span>
                  )}
                </div>
              </article>
            );
          },
        )}
  </div>
  )}

  {isContribuable ? (
    <ContributorBadge
      user={user}
      profile={contribuable}
      obligations={badgeObligations}
      qrCode={badgeQrCode}
      loading={loadingBadge}
      error={badgeError}
    />
  ) : !loadingOverview && overview ? (
    isAdmin ? (
      <AdminDashboardPanels
        data={overview.admin_dashboard}
        permissions={permissions}
      />
    ) : isCollector ? (
      <CollectorDashboardPanels
        data={overview.collector_dashboard}
        user={user}
        payments={overview.recent_payments}
        permissions={permissions}
        pendingSyncCount={pendingSyncCount}
        syncQueueError={syncQueueError}
      />
    ) : isFinancialManager ? (
      <FinancialDashboardPanels
        data={overview.financial_dashboard}
        payments={overview.recent_payments}
        monthlyRevenue={overview.monthly_revenue}
        permissions={permissions}
      />
    ) : (
      <>
      <div className="dashboard-analytics-grid">
        <section className="dashboard-panel dashboard-revenue-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">
                {t("Encaissements")}
              </span>
              <h2>{t("Évolution des recettes")}</h2>
            </div>
            <span className="dashboard-period">
              <CalendarDays size={14} aria-hidden="true" />
              {t("6 derniers mois")}
            </span>
          </div>

          {overview.monthly_revenue.length > 0 ? (
            <>
              <div className="dashboard-revenue-summary">
                <strong>
                  {formatAmount(
                    overview.stats.month_revenue ?? 0,
                    language,
                  )}
                </strong>
                <span>{t("encaissés ce mois")}</span>
              </div>
              <RevenueChart revenue={overview.monthly_revenue} />
            </>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucun encaissement enregistré sur cette période.")}
            </p>
          )}
        </section>

        <section className="dashboard-panel dashboard-status-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">
                
                {t("Suivi fiscal")}
              </span>
              <h2>{t("Statut des obligations")}</h2>
            </div>
            <ClipboardList
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>
          <ObligationChart
            statuses={overview.obligation_statuses}
          />
        </section>
      </div>

      <div className="dashboard-activity-grid">
        <section className="dashboard-panel dashboard-payments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">
                
                {t("Activité récente")}
              </span>
              <h2>{t("Derniers paiements")}</h2>
            </div>
            <Banknote
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          {overview.recent_payments.length > 0 ? (
            <div className="dashboard-table-scroll">
              <table className="dashboard-payments-table">
                <thead>
                  <tr>
                    <th>{t("Contribuable")}</th>
                    <th>{t("Taxe")}</th>
                    <th>{t("Date")}</th>
                    <th>{t("Montant")}</th>
                    {isCollector && <th>{t("Mode")}</th>}
                    {isCollector && <th>{t("Reste à payer")}</th>}
                    <th>{t("Statut")}</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recent_payments.map((payment) => {
                    const succeeded =
                      payment.status === "succes";
                    const pending =
                      payment.status === "en_attente";

                    return (
                      <tr key={payment.id}>
                        <td>
                          <span className="dashboard-taxpayer-cell">
                            <span className="dashboard-taxpayer-avatar">
                              {(payment.taxpayer || "?")
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                            <strong>
                              {payment.taxpayer || t("Contribuable")}
                            </strong>
                          </span>
                        </td>
                        <td>{payment.tax || "—"}</td>
                        <td>{formatDate(payment.created_at, language)}</td>
                        <td className="dashboard-payment-amount">
                          {formatAmount(payment.amount, language)}
                        </td>
                        {isCollector && (
                          <>
                            <td>{payment.moyen === "especes" ? t("Espèces") : payment.operator || "Mobile Money"}</td>
                            <td>{formatAmount(payment.remaining_amount, language)}</td>
                          </>
                        )}
                        <td>
                          <span
                            className={`dashboard-payment-status ${
                              succeeded
                                ? "success"
                                : pending
                                  ? "pending"
                                  : "failure"
                            }`}
                          >
                            {succeeded ? (
                              <CheckCircle2
                                size={13}
                                aria-hidden="true"
                              />
                            ) : pending ? (
                              <Clock3
                                size={13}
                                aria-hidden="true"
                              />
                            ) : (
                              <AlertCircle
                                size={13}
                                aria-hidden="true"
                              />
                            )}

                            {succeeded
                              ? t("Réussi")
                              : payment.status.replaceAll("_", " ")}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucun paiement récent à afficher.")}
            </p>
          )}
        </section>

        <section className="dashboard-panel dashboard-taxpayers-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">
                {t("Meilleurs contributeurs")}
              </span>
              <h2>{t("Contribuables actifs")}</h2>
            </div>
            <TrendingUp
              size={18}
              className="dashboard-heading-icon"
              aria-hidden="true"
            />
          </div>

          {overview.top_taxpayers.length > 0 ? (
            <ul className="dashboard-taxpayer-list">
              {overview.top_taxpayers.map((taxpayer, index) => (
                <li key={taxpayer.id}>
                  <span
                    className={`dashboard-taxpayer-avatar rank-${index + 1}`}
                  >
                    {taxpayer.name.charAt(0).toUpperCase() || "?"}
                  </span>
                  <span className="dashboard-taxpayer-name">
                    <strong>{taxpayer.name}</strong>
                    <span>{t("Contribuable")}</span>
                  </span>
                  <strong className="dashboard-taxpayer-total">
                    {formatAmount(taxpayer.total_paid, language)}
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty-state">
              
              {t("Aucun classement disponible pour votre compte.")}
            </p>
          )}
        </section>
      </div>
      </>
    )
  ) : null}
</section>


          {/* =================================================
              INFORMATIONS DU CONTRIBUABLE
              
              IMPORTANT :
              Cette section n'est affichée QUE pour
              le rôle contribuable.
          ================================================= */}

          {isContribuable && (
            <section className="dashboard-contribuable-card">
              {/* =================================================
                  EN-TÊTE
              ================================================= */}

              <div className="dashboard-contribuable-header">
                <div className="dashboard-contribuable-header-main">
                  <div className="dashboard-contribuable-section-icon blue">
                    <Building2 size={20} aria-hidden="true" />
                  </div>

                  <div>
                    <h2>{t("Informations du contribuable")}</h2>

                    <p>
                      
                      {t("Identité, coordonnées et informations administratives de votre profil.")}
                    </p>
                  </div>
                </div>

                {/* =================================================
                    STATUT
                ================================================= */}

                {contribuable && (
                  <span
                    className={`dashboard-contribuable-status ${
                      contribuable.statut === "actif" ? "active" : "inactive"
                    }`}
                  >
                    <span className="dashboard-contribuable-status-dot" />

                    {contribuable.statut === "actif" ? t("Actif") : t("Inactif")}
                  </span>
                )}
              </div>

              {/* =================================================
                  CHARGEMENT DU PROFIL
              ================================================= */}

              {loadingContribuable ? null : !contribuable ? (
                /* =================================================
                   PAS ENCORE DE PROFIL
                ================================================= */

                <div className="dashboard-contribuable-empty">
                  <div className="dashboard-contribuable-empty-icon">
                    <AlertCircle size={23} aria-hidden="true" />
                  </div>

                  <div className="dashboard-contribuable-empty-content">
                    <h3>{t("Informations manquantes")}</h3>

                    <p>
                      
                      {t("Votre dossier contribuable n’a pas encore été créé. Seul le responsable de la commune peut enregistrer ces informations. Vous pourrez ensuite proposer des modifications, qui devront être approuvées.")}
                    </p>
                  </div>
                </div>
              ) : (
                /* =================================================
                   PROFIL EXISTANT
                ================================================= */

                <>
                  <div className="dashboard-contribuable-grid">
                    {/* =================================================
                        RÉFÉRENCE
                    ================================================= */}

                    <div className="dashboard-contribuable-info highlight">
                      <div className="dashboard-contribuable-info-icon blue">
                        <FileText size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Référence")}</span>

                        <strong>{contribuable.reference || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        RAISON SOCIALE
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon blue">
                        <Building2 size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Raison sociale")}</span>

                        <strong>{contribuable.raison_sociale || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        CIN
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon purple">
                        <IdCard size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>CIN</span>

                        <strong>{contribuable.cin || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        NIF
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon orange">
                        <FileText size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>NIF</span>

                        <strong>{contribuable.nif || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        STAT
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon orange">
                        <FileText size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>STAT</span>

                        <strong>{contribuable.stat || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        TÉLÉPHONE
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon green">
                        <Phone size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Téléphone")}</span>

                        <strong>{contribuable.telephone || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        ACTIVITÉ
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon orange">
                        <BriefcaseBusiness size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Activité")}</span>

                        <strong>{contribuable.activite || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        EMPLACEMENT
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon purple">
                        <Store size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Emplacement")}</span>

                        <strong>{contribuable.emplacement || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        FOKONTANY
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon purple">
                        <MapPin size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Fokontany")}</span>

                        <strong>{contribuable.fokontany?.nom || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        ZONE
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon purple">
                        <MapPin size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Zone")}</span>

                        <strong>{contribuable.zone?.nom || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        MARCHÉ
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon green">
                        <Store size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Marché")}</span>

                        <strong>{contribuable.marche?.nom || "—"}</strong>
                      </div>
                    </div>

                    {/* =================================================
                        TYPE DE CONTRIBUABLE
                    ================================================= */}

                    <div className="dashboard-contribuable-info">
                      <div className="dashboard-contribuable-info-icon blue">
                        <UserRound size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Type de contribuable")}</span>

                        <strong>
                          {contribuable.contribuableType?.nom ||
                            contribuable.contribuable_type?.nom ||
                            "—"}
                        </strong>
                      </div>
                    </div>

                    {/* =================================================
                        ADRESSE
                    ================================================= */}

                    <div className="dashboard-contribuable-info full-width">
                      <div className="dashboard-contribuable-info-icon green">
                        <MapPin size={17} aria-hidden="true" />
                      </div>

                      <div className="dashboard-contribuable-info-content">
                        <span>{t("Adresse")}</span>

                        <strong>{contribuable.adresse || "—"}</strong>
                      </div>
                    </div>
                  </div>

                  {/* =================================================
                      PIED DE SECTION
                  ================================================= */}

                  <div className="dashboard-contribuable-footer">
                    <div className="dashboard-contribuable-footer-info">
                      <ShieldCheck size={17} aria-hidden="true" />

                      <span>
                        
                        {t("Toute modification proposée sera soumise à l’approbation du responsable de la commune.")}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="dashboard-contribuable-edit-button"
                      onClick={() => navigate(`/contribuable/${user.id}/edit`)}
                    >
                      <Pencil size={16} aria-hidden="true" />

                      <span>{t("Proposer une modification")}</span>

                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="dashboard-contribuable-button-arrow"
                      />
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}

      {activePage === "contribuable-add" &&
        user?.role === "responsable_commune" &&
        hasPermission("contribuables.create") && (
          <AddContribuableForm
            onSuccess={() => setActivePage("contribuable-list")}
            onCancel={() => setActivePage("dashboard")}
          />
        )}

      {activePage === "add-user" && hasPermission("users.create") && (
        <AddUserForm
          onSuccess={() => setActivePage("users")}
          onCancel={() => setActivePage("dashboard")}
        />
      )}

      {/* ===================================================
          PLACEHOLDER
      =================================================== */}

      {!["dashboard", "add-user", "contribuable-add"].includes(activePage) && (
        <div className="dashboard-placeholder">
          <div className="dashboard-placeholder-icon">
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v18" />
              <path d="M3 12h18" />
            </svg>
          </div>

          <h2>{t(getPageTitle())}</h2>

          <p>{t("Cette section sera disponible prochainement.")}</p>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
