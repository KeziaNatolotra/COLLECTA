import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Obligation = lazy(() => import("./pages/Obligation"));
const ObligationCreate = lazy(() => import("./pages/ObligationCreate"));
const ObligationGenerate = lazy(() => import("./pages/ObligationGenerate"));
const ObligationHistory = lazy(() => import("./pages/ObligationHistory"));
const ObligationDetail = lazy(() => import("./pages/ObligationDetail"));

export const obligationsRoutes: RouteObject[] = [
  {
    path: "/obligations",
    element: <Obligation />,
    children: [
      { path: "create", element: <ObligationCreate /> },
      { path: "generate", element: <ObligationGenerate /> },
      { path: "history", element: <ObligationHistory /> },
      { path: ":id", element: <ObligationDetail /> },
    ],
  },
];