import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Dashboard = lazy(() => import("./pages/Dashboard"));

/** Routes protégées (rendues dans AppLayout). */
export const dashboardRoutes: RouteObject[] = [
  { path: "/dashboard", element: <Dashboard /> },
];
