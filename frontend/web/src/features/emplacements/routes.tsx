import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Emplacement = lazy(() => import("./pages/Emplacement"));
const EmplacementCreate = lazy(() => import("./pages/EmplacementCreate"));
const EmplacementEdit = lazy(() => import("./pages/EmplacementEdit"));
const EmplacementDetail = lazy(() => import("./pages/EmplacementDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const emplacementsRoutes: RouteObject[] = [
  { path: "/emplacements", element: <Emplacement /> },
  { path: "/emplacements/create", element: <EmplacementCreate /> },
  { path: "/emplacements/:id/edit", element: <EmplacementEdit /> },
  { path: "/emplacements/:id", element: <EmplacementDetail /> },
];
