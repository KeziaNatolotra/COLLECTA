export interface Obligation {
  id: number;
  contribuable_id: number;
  taxe_id: number;
  montant: number | string;
  statut: string;
  date_echeance?: string | null;
}
