import { createContext, useContext, useState, type ReactNode } from 'react';

interface Courant {
  code: string | null;
  setCode: (code: string | null) => void;
}

const CourantContext = createContext<Courant | null>(null);

export function CourantProvider({ children }: { children: ReactNode }) {
  const [code, setCode] = useState<string | null>(null);
  return <CourantContext.Provider value={{ code, setCode }}>{children}</CourantContext.Provider>;
}

export function useCourant() {
  const ctx = useContext(CourantContext);
  if (!ctx) throw new Error('useCourant doit être utilisé dans un CourantProvider');
  return ctx;
}
