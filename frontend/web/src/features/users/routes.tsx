import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const User = lazy(() => import("./pages/User"));
const UserCreate = lazy(() => import("./pages/UserCreate"));
const UserDetail = lazy(() => import("./pages/UserDetail"));
const UserEdit = lazy(() => import("./pages/UserEdit"));
const UserPermissions = lazy(() => import("./pages/UserPermissions"));
const UserActivity = lazy(() => import("./pages/UserActivity"));

/** Routes protégées (rendues dans AppLayout). */
export const usersRoutes: RouteObject[] = [
  {
    path: "/users",
    element: <User />,
    children: [
      { path: "create", element: <UserCreate /> },
      { path: ":id", element: <UserDetail /> },
      { path: ":id/edit", element: <UserEdit /> },
      { path: ":id/permissions", element: <UserPermissions /> },
      { path: ":id/activity", element: <UserActivity /> },
    ],
  },
];
