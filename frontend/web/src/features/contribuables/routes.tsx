import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Contribuable = lazy(() => import("./pages/Contribuable"));
const ContribuableCreate = lazy(() => import("./pages/ContribuableCreate"));
const ContribuableDetail = lazy(() => import("./pages/ContribuableDetail"));
const ContribuableEdit = lazy(() => import("./pages/ContribuableEdit"));
const ContribuableObligations = lazy(() => import("./pages/ContribuableObligations"));
const ContribuableControls = lazy(() => import("./pages/ContribuableControls"));
const ContribuableQR = lazy(() => import("./pages/ContribuableQR"));

/** Routes protégées (rendues dans AppLayout). */
export const contribuablesRoutes: RouteObject[] = [
  {
    path: "/contribuable",
    element: <Contribuable />,
    children: [
      { path: "create", element: <ContribuableCreate /> },
      { path: ":id", element: <ContribuableDetail /> },
      { path: ":id/edit", element: <ContribuableEdit /> },
      { path: ":id/obligations", element: <ContribuableObligations /> },
    ],
  },
  { path: "/contribuable/:id/controls", element: <ContribuableControls /> },
  { path: "/contribuable/:id/QR", element: <ContribuableQR /> },
];
