import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Zone = lazy(() => import("./pages/Zone"));
const ZoneCreate = lazy(() => import("./pages/ZoneCreate"));
const ZoneEdit = lazy(() => import("./pages/ZoneEdit"));
const ZoneDetail = lazy(() => import("./pages/ZoneDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const zonesRoutes: RouteObject[] = [
  { path: "/zones", element: <Zone /> },
  { path: "/zones/create", element: <ZoneCreate /> },
  { path: "/zones/:id/edit", element: <ZoneEdit /> },
  { path: "/zones/:id", element: <ZoneDetail /> },
];
