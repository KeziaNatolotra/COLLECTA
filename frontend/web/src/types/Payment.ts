export interface Payment {
  id: number;
  obligation_id: number;
  montant: number | string;
  statut: string;
  reference_externe?: string | null;
  created_at?: string;
}
