export interface Role {
  id: number;
  nom: string;
  description: string | null;
  is_active: boolean;
  created_at?: string;
}
