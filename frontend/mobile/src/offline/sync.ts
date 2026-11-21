
import NetInfo from '@react-native-community/netinfo';
import { DeviceEventEmitter } from 'react-native';
import { api, ApiError } from '@/api';
import { confirmerMobileMoney } from '@/offline/confirmation';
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

    if (
      connexion.isConnected !== true ||
      connexion.isInternetReachable === false
    ) {
      return;
    }

    const operations = await lireFile();

    for (const operation of operations) {
      const d = operation.donnees;

      try {
        if (operation.type === 'controle') {
          if (
            !d.client_operation_id ||
            !d.qr_code ||
            !d.statut ||
            !d.effectue_at
          ) {
            console.warn(
              '[SYNC] Contrôle incomplet conservé dans la file :',
              operation.id
            );
            await mettreAJourOperation(operation.id, {
              statut: 'erreur',
            });
            continue;
          }

          await api('/api/controles', {
            method: 'POST',
            body: {
              client_operation_id: d.client_operation_id,
              qr_code: d.qr_code,
              statut:
                d.statut === 'a_suivre' ? 'anomalie' : d.statut,
              observation: d.observation ?? null,
              effectue_at: d.effectue_at,
            },
          });

          console.log('[SYNC] Contrôle accepté :', operation.id);
          await retirerOperation(operation.id);
          DeviceEventEmitter.emit('COLLECTA:controles-synchronises');
          DeviceEventEmitter.emit('COLLECTA:synchronise');
        } else if (operation.type === 'paiement') {
          if (
            !d.client_operation_id ||
            !d.obligation_id ||
            !d.montant ||
            !d.moyen ||
            !d.effectue_at
          ) {
            console.warn(
              '[SYNC] Paiement incomplet conservé dans la file :',
              operation.id
            );
            await mettreAJourOperation(operation.id, {
              statut: 'erreur',
            });
            continue;
          }

          const paiementSync = await api<any>('/api/paiements', {
            method: 'POST',
            body: {
              client_operation_id: d.client_operation_id,
              obligation_id: d.obligation_id,
              montant: d.montant,
              moyen: d.moyen,
              operateur: d.operateur ?? null,
              numero_telephone: d.numero_telephone ?? null,
              effectue_at: d.effectue_at,
            },
          });

          if (d.moyen === 'mobile_money') {
            try {
              await confirmerMobileMoney(paiementSync);
            } catch (e) {
              console.warn('[SYNC] Confirmation Mobile Money différée :', e);
            }
          }
          console.log('[SYNC] Paiement accepté :', operation.id);
          await retirerOperation(operation.id);
          DeviceEventEmitter.emit('COLLECTA:synchronise');
          DeviceEventEmitter.emit('COLLECTA:paiements-synchronises');
        } else {
          console.warn(
            '[SYNC] Type d’opération inconnu, conservé dans la file :',
            operation.id
          );
          await mettreAJourOperation(operation.id, {
            statut: 'erreur',
          });
        }
      } catch (e) {
        const message =
          e instanceof ApiError
            ? `HTTP ${e.status} : ${e.message}`
            : e instanceof Error
              ? e.message
              : String(e);

        console.error(
          '[SYNC] Échec de synchronisation :',
          operation.id,
          message
        );

        DeviceEventEmitter.emit('COLLECTA:erreur-synchronisation', {
          operationId: operation.id,
          message,
        });

        await mettreAJourOperation(operation.id, {
          statut: 'erreur',
          tentatives: (operation.tentatives ?? 0) + 1,
        });

        if (e instanceof ApiError && [0, 401, 403].includes(e.status)) {
          break;
        }

        if (
          e instanceof ApiError &&
          e.status >= 400 &&
          e.status < 500
        ) {
          continue;
        }

        break;
      }
    }
  } catch (e) {
    console.error('[SYNC] Impossible de lire ou traiter la file :', e);
  } finally {
    synchronisationEnCours = false;
  }
}

export function surveillerConnexion(): () => void {
  return NetInfo.addEventListener((etat) => {
    if (
      etat.isConnected === true &&
      etat.isInternetReachable !== false
    ) {
      void synchroniserOperations();
    }
  });
}
