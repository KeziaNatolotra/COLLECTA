import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Profile = lazy(() => import("./pages/Profile"));
const ProfileEdit = lazy(() => import("./pages/ProfileEdit"));

/** Routes protégées (rendues dans AppLayout). */
export const profileRoutes: RouteObject[] = [
  { path: "/profile", element: <Profile /> },
  { path: "/profile/edit", element: <ProfileEdit /> },
];
