import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Role = lazy(() => import("./pages/Role"));
const RoleCreate = lazy(() => import("./pages/RoleCreate"));
const RoleDetail = lazy(() => import("./pages/RoleDetail"));
const RoleEdit = lazy(() => import("./pages/RoleEdit"));
const RolePermissions = lazy(() => import("./pages/RolePermissions"));

/** Routes protégées (rendues dans AppLayout). */
export const rolesRoutes: RouteObject[] = [
  {
    path: "/roles",
    element: <Role />,
    children: [
      { path: "create", element: <RoleCreate /> },
      { path: ":id", element: <RoleDetail /> },
      { path: ":id/edit", element: <RoleEdit /> },
    ],
  },
  { path: "/roles/:id/permissions", element: <RolePermissions /> },
];
