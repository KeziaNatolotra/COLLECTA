export interface User {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  is_active?: boolean;
  created_at?: string;
}
