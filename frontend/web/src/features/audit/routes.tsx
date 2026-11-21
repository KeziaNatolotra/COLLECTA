import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const AuditLog = lazy(() => import("./pages/AuditLog"));
const AuditDetail = lazy(() => import("./pages/AuditDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const auditRoutes: RouteObject[] = [
  { path: "/audit", element: <AuditLog /> },
  { path: "/audit/:id", element: <AuditDetail /> },
];
