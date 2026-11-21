import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Notification = lazy(() => import("./pages/Notification"));
const NotificationSettings = lazy(() => import("./pages/NotificationSettings"));

/** Routes protégées (rendues dans AppLayout). */
export const notificationsRoutes: RouteObject[] = [
  { path: "/notifications", element: <Notification /> },
  { path: "/notifications/settings", element: <NotificationSettings /> },
];
