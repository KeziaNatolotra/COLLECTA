import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, api, clearToken, getToken, saveToken } from "./api";

interface Agent {
  id: number;
  nom: string;
  prenom: string | null;
  email: string;
  role: string;
}

interface AuthState {
  agent: Agent | null;
  permissions: string[];
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Au démarrage : si un jeton est stocké, on vérifie qu'il est encore valide
  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (token) {
          const res = await api<{ user: Agent; permissions: string[] }>("/api/user");
          setAgent(res.user);
          setPermissions(res.permissions);
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) await clearToken();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; user: Agent; permissions: string[] }>(
      "/api/mobile/login",
      { method: "POST", body: { email, password }, auth: false }
    );
    await saveToken(res.token);
    setAgent(res.user);
    setPermissions(res.permissions);
  };

  const logout = async () => {
    try {
      await api("/api/mobile/logout", { method: "POST" });
    } catch {}
    await clearToken();
    setAgent(null);
    setPermissions([]);
  };

  return (
    <AuthContext.Provider value={{ agent, permissions, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans un AuthProvider");
  return ctx;
}
