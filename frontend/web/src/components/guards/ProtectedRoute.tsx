import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

interface ProtectedRouteProps {
  loading: boolean;
  authenticated: boolean;
  children: ReactNode;
}

export default function ProtectedRoute({
  loading,
  authenticated,
  children,
}: ProtectedRouteProps) {
  const location = useLocation();

  if (loading) return null;
  if (!authenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return children;
}
