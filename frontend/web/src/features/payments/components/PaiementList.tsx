import { useEffect, useState } from "react";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Paiement {
  id: number;
  montant: string;
  statut: string;
  obligation: {
    contribuable: { nom: string; prenom: string | null };
    taxe: { libelle: string };
  };
  transaction: {
    reference_externe: string;
    statut: string;
  };
}

export default function PaiementList() {
  const { t } = useLanguage();
  const [paiements, setPaiements] = useState<Paiement[]>([]);

  const fetchPaiements = () => {
    api.get("/api/paiements").then((res) => setPaiements(res.data));
  };

  useEffect(() => {
    fetchPaiements();
  }, []);

  const simuler = async (referenceExterne: string, resultat: "succes" | "echec") => {
    await api.patch(`/api/mock-mobile-money/${referenceExterne}/callback`, { resultat });
    fetchPaiements();
  };

  return (
    <div>
      <h3>{t("Paiements")}</h3>
      {paiements.length === 0 ? (
        <p>{t("Aucun paiement trouvé.")}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{t("Contribuable")}</th>
              <th>{t("Taxe")}</th>
              <th>{t("Montant")}</th>
              <th>{t("Référence")}</th>
              <th>{t("Statut")}</th>
              <th>{t("Simuler (test)")}</th>
            </tr>
          </thead>
          <tbody>
            {paiements.map((p) => (
              <tr key={p.id}>
                <td>{p.obligation.contribuable.nom} {p.obligation.contribuable.prenom}</td>
                <td>{p.obligation.taxe.libelle}</td>
                <td>{p.montant} Ar</td>
                <td>{p.transaction.reference_externe}</td>
                <td>{p.transaction.statut}</td>
                <td>
                  {p.transaction.statut === "pending" && (
                    <>
                      <button onClick={() => simuler(p.transaction.reference_externe, "succes")}>
                        
                        {t("✅ Succès")}
                      </button>{" "}
                      <button onClick={() => simuler(p.transaction.reference_externe, "echec")}>
                        
                        {t("❌ Échec")}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}