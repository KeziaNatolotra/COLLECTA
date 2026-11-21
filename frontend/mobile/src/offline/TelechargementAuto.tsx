import { useEffect } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useAuth } from '@/auth';
import { surveillerConnexion, verifierConnexion } from '@/offline/network';
import { telechargerDonneesHorsLigne } from '@/offline/telechargement';

export default function TelechargementAuto() {
  const { agent } = useAuth();

  useEffect(() => {
    if (!agent || agent.role !== 'agent_collecteur') return;
    let enCours = false;

    const lancer = async () => {
      if (enCours) return;
      enCours = true;
      try {
        if (!(await verifierConnexion())) return;
        const n = await telechargerDonneesHorsLigne();
        console.log('[HORS-LIGNE] Fiches téléchargées :', n);
        DeviceEventEmitter.emit('COLLECTA:synchronise');
      } catch (e) {
        console.warn('[HORS-LIGNE] Téléchargement impossible :', e);
      } finally {
        enCours = false;
      }
    };

    void lancer();
    return surveillerConnexion((ok) => {
      if (ok) void lancer();
    });
  }, [agent?.id]);

  return null;
}
