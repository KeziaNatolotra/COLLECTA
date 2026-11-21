import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const QRCode = lazy(() => import("./pages/QRCode"));
const QRGenerate = lazy(() => import("./pages/QRGenerate"));
const QRVerify = lazy(() => import("./pages/QRVerify"));
const QRPrivateNotice = lazy(() => import("./pages/QRPrivateNotice"));

/** Routes accessibles sans authentification. */
export const qrPublicRoutes: RouteObject[] = [
  { path: "/qr-public/:code", element: <QRPrivateNotice /> },
];

/** Routes protégées (rendues dans AppLayout). */
export const qrRoutes: RouteObject[] = [
  { path: "/qr", element: <QRCode /> },
  { path: "/qr/create", element: <QRGenerate /> },
  { path: "/qr/generate", element: <QRGenerate /> },
  { path: "/qr/verify", element: <QRVerify /> },
];
