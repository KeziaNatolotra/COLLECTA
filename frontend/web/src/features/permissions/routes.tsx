import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Permission = lazy(() => import("./pages/Permission"));
const PermissionDetail = lazy(() => import("./pages/PermissionDetail"));
const PermissionRoleManager = lazy(() => import("./pages/PermissionRoleManager"));

/** Routes protégées (rendues dans AppLayout). */
export const permissionsRoutes: RouteObject[] = [
  {
    path: "/permissions",
    element: <Permission />,
    children: [
      { path: "create", element: <PermissionDetail /> },
      { path: "roles", element: <PermissionRoleManager /> },
      { path: "roles/:roleId", element: <PermissionRoleManager /> },
      { path: ":id/edit", element: <PermissionDetail /> },
      { path: ":id", element: <PermissionDetail /> },
    ],
  },
];
