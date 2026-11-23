import type { OperationHorsLigne } from '@/offline/queue';
import {
  enregistrerValeurLocale,
  lireValeurLocale,
} from '@/offline/storage';

const HISTORY_KEY = '@COLLECTA/operations_synchronisees';

export type OperationSynchronisee = Omit<
  OperationHorsLigne,
  'statut'
> & {
  statut: 'synchronise';
  synchronise_at: string;
};

export async function lireHistoriqueSynchronise(): Promise<OperationSynchronisee[]> {
  const contenu = await lireValeurLocale(HISTORY_KEY);
  if (!contenu) return [];

  try {
    const operations: unknown = JSON.parse(contenu);
    if (!Array.isArray(operations)) throw new Error('Format invalide');
    return operations as OperationSynchronisee[];
  } catch {
    throw new Error(
      "L'historique local est illisible. Les données ne seront pas supprimées automatiquement."
    );
  }
}

export async function ajouterHistoriqueSynchronise(
  operation: OperationHorsLigne
): Promise<void> {
  const historique = await lireHistoriqueSynchronise();

  if (historique.some((item) => item.id === operation.id)) return;

  const operationSynchronisee: OperationSynchronisee = {
    ...operation,
    statut: 'synchronise',
    synchronise_at: new Date().toISOString(),
  };

  await enregistrerValeurLocale(
    HISTORY_KEY,
    JSON.stringify([operationSynchronisee, ...historique])
  );
}
