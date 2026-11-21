import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const Transaction = lazy(() => import("./pages/Transaction"));

export const transactionsRoutes: RouteObject[] = [
  { path: "/transactions", element: <Transaction /> },
];
