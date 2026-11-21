import { lazy } from "react";
import type { RouteObject } from "react-router-dom";
const Agent = lazy(() => import("./pages/Agent"));
const AgentCreate = lazy(() => import("./pages/AgentCreate"));
const AgentZones = lazy(() => import("./pages/AgentZones"));
const AgentActivity = lazy(() => import("./pages/AgentActivity"));
const AgentEdit = lazy(() => import("./pages/AgentEdit"));
const AgentDetail = lazy(() => import("./pages/AgentDetail"));

/** Routes protégées (rendues dans AppLayout). */
export const agentsRoutes: RouteObject[] = [
  { path: "/agents", element: <Agent /> },
  { path: "/agents/create", element: <AgentCreate /> },
  { path: "/agents/:id/zones", element: <AgentZones /> },
  { path: "/agents/:id/activity", element: <AgentActivity /> },
  { path: "/agents/:id/edit", element: <AgentEdit /> },
  { path: "/agents/:id", element: <AgentDetail /> },
];
