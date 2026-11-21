import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Sync = lazy(() => import("./pages/Sync"));
const SyncHistory = lazy(() => import("./pages/SyncHistory"));

/** Routes protégées (rendues dans AppLayout). */
export const offlineRoutes: RouteObject[] = [
  { path: "/sync", element: <Sync /> },
  { path: "/sync/history", element: <SyncHistory /> },
];
