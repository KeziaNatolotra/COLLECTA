import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Marche = lazy(() => import("./pages/Marche"));
const MarcheCreate = lazy(() => import("./pages/MarcheCreate"));
const MarcheEdit = lazy(() => import("./pages/MarcheEdit"));
const MarcheDetail = lazy(() => import("./pages/MarcheDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const marchesRoutes: RouteObject[] = [
  { path: "/marches", element: <Marche /> },
  { path: "/marches/create", element: <MarcheCreate /> },
  { path: "/marches/:id/edit", element: <MarcheEdit /> },
  { path: "/marches/:id", element: <MarcheDetail /> },
];
