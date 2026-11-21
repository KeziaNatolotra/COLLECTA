import { useEffect, useState } from "react";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Obligation {
  id: number;
  contribuable: { nom: string; prenom: string | null };
  taxe: { libelle: string };
  date_echeance: string;
  montant_du: string;
  montant_paye: string;
  statut: string;
}

export default function ObligationList() {
  const { t } = useLanguage();
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/obligations")
      .then((response) => {
        if (active) {
          setObligations(response.data);
          setError("");
        }
      })
      .catch((error: unknown) => {
        console.error("Impossible de charger les obligations.", error);
        if (active) setError(t("Impossible de charger les obligations."));
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <h3>{t("Liste des obligations")}</h3>
      {error && <p role="alert">{error}</p>}

      {error ? null : obligations.length === 0 ? (
        <p>{t("Aucune obligation trouvée.")}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{t("Contribuable")}</th>
              <th>{t("Taxe")}</th>
              <th>{t("Échéance")}</th>
              <th>{t("Montant dû")}</th>
              <th>{t("Statut")}</th>
            </tr>
          </thead>
          <tbody>
            {obligations.map((o) => (
              <tr key={o.id}>
                <td>{o.contribuable.nom} {o.contribuable.prenom}</td>
                <td>{o.taxe.libelle}</td>
                <td>{o.date_echeance.slice(0, 10)}</td>
                <td>{o.montant_du} Ar</td>
                <td>{o.statut}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}