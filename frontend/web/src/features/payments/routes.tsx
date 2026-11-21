import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Payment = lazy(() => import("./pages/Payment"));

/** Routes protégées (rendues dans AppLayout). */
export const paymentsRoutes: RouteObject[] = [
  { path: "/paiements", element: <Payment /> },
];
