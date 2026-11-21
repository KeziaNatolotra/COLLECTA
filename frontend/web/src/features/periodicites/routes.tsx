import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Periodicite = lazy(() => import("./pages/Periodicite"));
const PeriodiciteCreate = lazy(() => import("./pages/PeriodiciteCreate"));
const PeriodiciteEdit = lazy(() => import("./pages/PeriodiciteEdit"));
const PeriodiciteDetail = lazy(() => import("./pages/PeriodiciteDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const periodicitesRoutes: RouteObject[] = [
  {
    path: "/periodicites",
    element: <Periodicite />,
    children: [
      { path: "create", element: <PeriodiciteCreate /> },
      { path: ":id/edit", element: <PeriodiciteEdit /> },
      { path: ":id", element: <PeriodiciteDetail /> },
    ],
  },
];
