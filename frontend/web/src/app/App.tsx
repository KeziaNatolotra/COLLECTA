import { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import { LanguageProvider, useLanguage } from "@/i18n/LanguageProvider";
import AppRouter from "./router";

function LoadingScreen() {
  const { t } = useLanguage();
  return <div className="loading-state" role="status">{t("Chargement de l’écran…")}</div>;
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingScreen />}>
          <AppRouter />
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  );
}
