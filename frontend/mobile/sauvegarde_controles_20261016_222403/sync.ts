import NetInfo from '@react-native-community/netinfo';
import { api, ApiError } from '@/api';
import {
  lireFile,
  retirerOperation,
  mettreAJourOperation,
} from '@/offline/queue';

let synchronisationEnCours = false;

export async function synchroniserOperations(): Promise<void> {
  if (synchronisationEnCours) return;

  synchronisationEnCours = true;

  try {
    const connexion = await NetInfo.fetch();

    if (connexion.isConnected !== true) return;

    const operations = await lireFile();

    for (const operation of operations) {
      try {
        await api('/api/controles', {
          method: 'POST',
          body: {
            contribuable_id: operation.donnees.contribuable_id,
            resultat: operation.donnees.resultat,
            observation: operation.donnees.observation,
          },
        });

        // Ne supprimer qu'après une réponse positive du serveur.
        await retirerOperation(operation.id);
      } catch (e) {
        await mettreAJourOperation(operation.id, {
          statut: 'erreur',
          tentatives: operation.tentatives + 1,
        });

        // Garder l'ordre : ne pas envoyer les suivantes si celle-ci échoue.
        if (e instanceof ApiError && e.status !== 0) {
          break;
        }

        break;
      }
    }
  } finally {
    synchronisationEnCours = false;
  }
}

export function surveillerConnexion(): () => void {
  return NetInfo.addEventListener((etat) => {
    if (etat.isConnected === true) {
      void synchroniserOperations();
    }
  });
}
