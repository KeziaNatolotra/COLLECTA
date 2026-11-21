import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const ContribuableType = lazy(() => import("./pages/ContribuableType"));
const ContribuableTypeCreate = lazy(() => import("./pages/ContribuableTypeCreate"));
const ContribuableTypeDetail = lazy(() => import("./pages/ContribuableTypeDetail"));
const ContribuableTypeEdit = lazy(() => import("./pages/ContribuableTypeEdit"));

/** Routes protégées (rendues dans AppLayout). */
export const contribuableTypesRoutes: RouteObject[] = [
  { path: "/contribuables-types", element: <ContribuableType /> },
  { path: "/contribuables-types/create", element: <ContribuableTypeCreate /> },
  { path: "/contribuables-types/:id", element: <ContribuableTypeDetail /> },
  { path: "/contribuables-types/:id/edit", element: <ContribuableTypeEdit /> },
];
