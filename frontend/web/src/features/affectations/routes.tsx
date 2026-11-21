import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Affectation = lazy(() => import("./pages/Affectation"));
const AffectationCreate = lazy(() => import("./pages/AffectationCreate"));
const AffectationDetail = lazy(() => import("./pages/AffectationDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const affectationsRoutes: RouteObject[] = [
  {
    path: "/affectations",
    element: <Affectation />,
    children: [
      { path: "create", element: <AffectationCreate /> },
      { path: ":id", element: <AffectationDetail /> },
    ],
  },
];
