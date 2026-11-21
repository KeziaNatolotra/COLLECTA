export interface Taxe {
  id: number;
  code: string;
  libelle: string;
  description: string | null;
  nature: "taxe" | "redevance";
  type_montant: "fixe" | "regle";
  montant: number | string | null;
  montant_fixe: number | string | null;
  regle_calcul: string | null;
  base_calcul:
    | "surface"
    | "nombre_unites"
    | "jour_stand"
    | "nombre_jours"
    | "nombre_nuitees"
    | "quantite"
    | "pourcentage"
    | "tranche"
    | "base_imposable"
    | null;
  parametres_calcul?: (
    | "surface"
    | "nombre_unites"
    | "jour_stand"
    | "nombre_jours"
    | "nombre_nuitees"
    | "quantite"
    | "pourcentage"
    | "tranche"
  )[] | null;
  tranches?: {
    minimum: number | string;
    maximum: number | string | null;
    montant: number | string;
  }[] | null;
  tarif_unitaire: number | string | null;
  contribuables_type_id: number | null;
  zone_id: number | null;
  marche_id: number | null;
  fokontany_id: number | null;
  contribuableType?: { id: number; nom: string } | null;
  zoneReference?: { id: number; nom: string } | null;
  marcheReference?: { id: number; nom: string } | null;
  fokontanyReference?: { id: number; nom: string } | null;
  periodicite_id: number | null;
  periodicite?: { id: number; libelle: string; frequence?: string } | null;
  n: number | null;
  delai: number;
  delai_paiement_jours: number;
  partiel: boolean;
  date_debut: string | null;
  date_fin: string | null;
  created_at?: string | null;
  is_active: boolean;
}
