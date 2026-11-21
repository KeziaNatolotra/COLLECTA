
import AsyncStorage from '@react-native-async-storage/async-storage';

const QUEUE_KEY = '@COLLECTA/operations_en_attente';

export type OperationHorsLigne = {
  id: string;
  type: 'controle';
  donnees: {
    contribuable_id: number;
    resultat:
      | 'conforme'
      | 'paiement_a_effectuer'
      | 'retard'
      | 'non_identifie'
      | 'anomalie';
    observation: string | null;
    effectue_at: string;
  };
  statut: 'en_attente' | 'erreur';
  tentatives: number;
};

export async function lireFile(): Promise<OperationHorsLigne[]> {
  const contenu = await AsyncStorage.getItem(QUEUE_KEY);

  if (!contenu) return [];

  try {
    const operations: unknown = JSON.parse(contenu);

    if (!Array.isArray(operations)) {
      throw new Error('Format invalide');
    }

    return operations as OperationHorsLigne[];
  } catch {
    throw new Error(
      'La file locale est illisible. Les données ne seront pas supprimées automatiquement.'
    );
  }
}

export async function ajouterOperation(
  operation: OperationHorsLigne
): Promise<void> {
  const operations = await lireFile();

  if (operations.some((item) => item.id === operation.id)) {
    return;
  }

  operations.push(operation);

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(operations));
}

export async function retirerOperation(id: string): Promise<void> {
  const operations = await lireFile();
  const restantes = operations.filter((item) => item.id !== id);

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(restantes));
}

export async function mettreAJourOperation(
  id: string,
  modifications: Partial<OperationHorsLigne>
): Promise<void> {
  const operations = await lireFile();

  const misesAJour = operations.map((item) =>
    item.id === id ? { ...item, ...modifications } : item
  );

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(misesAJour));
}
