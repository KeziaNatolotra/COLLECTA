import { Navigate, useRoutes, type RouteObject } from "react-router-dom";
import AppLayout from "@/layouts/AppLayout/AppLayout";
import { authPublicRoutes, authRoutes } from "@/features/auth/routes";
import { dashboardRoutes } from "@/features/dashboard/routes";
import { usersRoutes } from "@/features/users/routes";
import { rolesRoutes } from "@/features/roles/routes";
import { permissionsRoutes } from "@/features/permissions/routes";
import { contribuablesRoutes } from "@/features/contribuables/routes";
import { contribuableTypesRoutes } from "@/features/contribuable-types/routes";
import { taxesRoutes } from "@/features/taxes/routes";
import { periodicitesRoutes } from "@/features/periodicites/routes";
import { affectationsRoutes } from "@/features/affectations/routes";
import { obligationsRoutes } from "@/features/obligations/routes";
import { exonerationsRoutes } from "@/features/exonerations/routes";
import { paymentsRoutes } from "@/features/payments/routes";
import { transactionsRoutes } from "@/features/transactions/routes";
import { qrPublicRoutes, qrRoutes } from "@/features/qr/routes";
import { agentsRoutes } from "@/features/agents/routes";
import { zonesRoutes } from "@/features/zones/routes";
import { fokontanyRoutes } from "@/features/fokontany/routes";
import { marchesRoutes } from "@/features/marches/routes";
import { emplacementsRoutes } from "@/features/emplacements/routes";
import { controlsRoutes } from "@/features/controls/routes";
import { reportsRoutes } from "@/features/reports/routes";
import { notificationsRoutes } from "@/features/notifications/routes";
import { auditRoutes } from "@/features/audit/routes";
import { profileRoutes } from "@/features/profile/routes";
import { offlineRoutes } from "@/features/offline/routes";

const routes: RouteObject[] = [
  // --- Routes publiques ---
  ...authPublicRoutes,
  ...qrPublicRoutes,

  // --- Routes protégées (session requise) ---
  {
    element: <AppLayout />,
    children: [
      ...authRoutes,
      ...dashboardRoutes,
      ...usersRoutes,
      ...rolesRoutes,
      ...permissionsRoutes,
      ...contribuablesRoutes,
      ...contribuableTypesRoutes,
      ...taxesRoutes,
      ...periodicitesRoutes,
      ...affectationsRoutes,
      ...obligationsRoutes,
      ...exonerationsRoutes,
      ...paymentsRoutes,
      ...transactionsRoutes,
      ...qrRoutes,
      ...agentsRoutes,
      ...zonesRoutes,
      ...fokontanyRoutes,
      ...marchesRoutes,
      ...emplacementsRoutes,
      ...controlsRoutes,
      ...reportsRoutes,
      ...notificationsRoutes,
      ...auditRoutes,
      ...profileRoutes,
      ...offlineRoutes,
    ],
  },

  { path: "/", element: <Navigate to="/dashboard" replace /> },
  { path: "*", element: <Navigate to="/dashboard" replace /> },
];

export default function AppRouter() {
  return useRoutes(routes);
}
