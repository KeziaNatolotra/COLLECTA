import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Fokontany = lazy(() => import("./pages/Fokontany"));
const FokontanyCreate = lazy(() => import("./pages/FokontanyCreate"));
const FokontanyEdit = lazy(() => import("./pages/FokontanyEdit"));
const FokontanyDetail = lazy(() => import("./pages/FokontanyDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const fokontanyRoutes: RouteObject[] = [
  { path: "/fokontany", element: <Fokontany /> },
  { path: "/fokontany/create", element: <FokontanyCreate /> },
  { path: "/fokontany/:id/edit", element: <FokontanyEdit /> },
  { path: "/fokontany/:id", element: <FokontanyDetail /> },
];
