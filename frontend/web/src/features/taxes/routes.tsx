import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Taxe = lazy(() => import("./pages/Taxe"));
const TaxeCreate = lazy(() => import("./pages/TaxeCreate"));
const TaxeHistory = lazy(() => import("./pages/TaxeHistory"));
const TaxeEdit = lazy(() => import("./pages/TaxeEdit"));
const TaxeDetail = lazy(() => import("./pages/TaxeDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const taxesRoutes: RouteObject[] = [
  {
    path: "/taxes",
    element: <Taxe />,
    children: [
      { path: "create", element: <TaxeCreate /> },
      { path: ":id/history", element: <TaxeHistory /> },
      { path: ":id/edit", element: <TaxeEdit /> },
      { path: ":id", element: <TaxeDetail /> },
    ],
  },
];
