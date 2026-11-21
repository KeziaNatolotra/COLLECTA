export interface Contribuable {
  id: number;
  user_id: number;
  reference: string;
  raison_sociale?: string | null;
  cin?: string | null;
  nif?: string | null;
  stat?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  contribuables_type_id?: number | null;
  fokontany_id?: number | null;
  zone_id?: number | null;
  marche_id?: number | null;
  statut?: string | null;
}
