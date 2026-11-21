import type { ReactNode } from "react";
import LanguageSwitcher from "@/i18n/LanguageSwitcher";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-layout">
      <div className="auth-language-switcher">
        <LanguageSwitcher />
      </div>
      <div className="auth-card">{children}</div>
    </main>
  );
}
