import {
  enregistrerValeurLocale,
  lireValeurLocale,
} from '@/offline/storage';

const QUEUE_KEY = '@COLLECTA/operations_en_attente';

export type OperationHorsLigne = {
  id: string;
  type: 'controle' | 'paiement';
  donnees: {
    client_operation_id?: string;
    effectue_at: string;
    // Contrôle
    qr_code?: string;
    statut?: string;
    observation?: string | null;
    // Paiement
    obligation_id?: number;
    montant?: number;
    numero_telephone?: string | null;
    operateur?: string | null;
    moyen?: string;
    contribuable_id?: number;
    resultat?: string;
  };
  statut: 'en_attente' | 'erreur';
  tentatives: number;
};

export async function lireFile(): Promise<OperationHorsLigne[]> {
  const contenu = await lireValeurLocale(QUEUE_KEY);
  if (!contenu) return [];
  try {
    const operations: unknown = JSON.parse(contenu);
    if (!Array.isArray(operations)) throw new Error('Format invalide');
    return operations as OperationHorsLigne[];
  } catch {
    return [];
  }
}

export async function ajouterOperation(operation: OperationHorsLigne): Promise<void> {
  const operations = await lireFile();
  if (operations.some((item) => item.id === operation.id)) return;
  operations.push(operation);
  await enregistrerValeurLocale(QUEUE_KEY, JSON.stringify(operations));
}

export async function retirerOperation(id: string): Promise<void> {
  const operations = await lireFile();
  await enregistrerValeurLocale(
    QUEUE_KEY,
    JSON.stringify(operations.filter((item) => item.id !== id))
  );
}

export async function mettreAJourOperation(
  id: string,
  modifications: Partial<OperationHorsLigne>
): Promise<void> {
  const operations = await lireFile();
  await enregistrerValeurLocale(
    QUEUE_KEY,
    JSON.stringify(operations.map((item) =>
      item.id === id ? { ...item, ...modifications } : item
    ))
  );
}
