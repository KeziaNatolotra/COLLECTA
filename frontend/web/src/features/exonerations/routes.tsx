import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Exoneration = lazy(() => import("./pages/Exoneration"));

/** Routes protégées (rendues dans AppLayout). */
export const exonerationsRoutes: RouteObject[] = [
  { path: "/exonerations", element: <Exoneration /> },
];
