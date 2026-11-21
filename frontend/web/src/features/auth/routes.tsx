import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import AuthLayout from "@/layouts/AuthLayout/AuthLayout";
const Login = lazy(() => import("./pages/Login"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const VerifyAccount = lazy(() => import("./pages/VerifyAccount"));
const ChangePassword = lazy(() => import("./pages/ChangePassword"));

/** Routes accessibles sans authentification (affichées dans AuthLayout). */
export const authPublicRoutes: RouteObject[] = [
  { path: "/login", element: <Login /> },
  { path: "/forgot-password", element: <AuthLayout><ForgotPassword /></AuthLayout> },
  { path: "/reset-password/:token", element: <AuthLayout><ResetPassword /></AuthLayout> },
];

/** Routes protégées (rendues dans AppLayout). */
export const authRoutes: RouteObject[] = [
  { path: "/change-password", element: <ChangePassword /> },
  { path: "/verify-account", element: <VerifyAccount /> },
];
