import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Report = lazy(() => import("./pages/Report"));
const RevenueReport = lazy(() => import("./pages/RevenueReport"));
const RevenueStateReport = lazy(() => import("./pages/RevenueStateReport"));
const TaxpayerReport = lazy(() => import("./pages/TaxpayerReport"));
const LateTaxpayerReport = lazy(() => import("./pages/LateTaxpayerReport"));
const ControlReport = lazy(() => import("./pages/ControlReport"));
const TaxReport = lazy(() => import("./pages/TaxReport"));
const ZoneReport = lazy(() => import("./pages/ZoneReport"));
const AgentReport = lazy(() => import("./pages/AgentReport"));
const PaymentReport = lazy(() => import("./pages/PaymentReport"));

/** Routes protégées (rendues dans AppLayout). */
export const reportsRoutes: RouteObject[] = [
  { path: "/rapports", element: <Report /> },
  { path: "/rapports/recettes", element: <RevenueReport /> },
  { path: "/rapports/etat-recettes", element: <RevenueStateReport /> },
  { path: "/rapports/contribuables", element: <TaxpayerReport /> },
  { path: "/rapports/retards", element: <LateTaxpayerReport /> },
  { path: "/rapports/controles", element: <ControlReport /> },
  { path: "/rapports/taxes", element: <TaxReport /> },
  { path: "/rapports/zones", element: <ZoneReport /> },
  { path: "/rapports/agents", element: <AgentReport /> },
  { path: "/rapports/paiements", element: <PaymentReport /> },
];
