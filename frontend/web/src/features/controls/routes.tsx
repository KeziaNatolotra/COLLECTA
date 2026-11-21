import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Control = lazy(() => import("./pages/Control"));
const ControlCreate = lazy(() => import("./pages/ControlCreate"));
const ControlAnomalies = lazy(() => import("./pages/ControlAnomalies"));
const ControlDetail = lazy(() => import("./pages/ControlDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const controlsRoutes: RouteObject[] = [
  { path: "/controles", element: <Control /> },
  { path: "/controles/create", element: <ControlCreate /> },
  { path: "/controles/anomalies", element: <ControlAnomalies /> },
  { path: "/controles/:id", element: <ControlDetail /> },
];
