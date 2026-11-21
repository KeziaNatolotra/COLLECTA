import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { lireFiche, lireFichesSynchronisees } from '@/offline/fiches';

const resteDe = (o: any) =>
  Number(o.reste_a_payer ?? Number(o.montant_du) - Number(o.montant_paye));

export default function useRetards(): number {
  const [total, setTotal] = useState(0);

  const calculer = useCallback(async () => {
    try {
      const liste = await lireFichesSynchronisees();
      const aujourdhui = new Date(new Date().toDateString());
      let n = 0;
      for (const f of liste) {
        const fiche: any = await lireFiche(f.code);
        const obligations: any[] = fiche?.obligations ?? [];
        const enRetard = obligations.some(
          (o) =>
            resteDe(o) > 0 &&
            (o.statut === 'en_retard' ||
              ((o.statut === 'a_payer' || o.statut === 'partiellement_payee') &&
                new Date(o.date_echeance) < aujourdhui))
        );
        if (enRetard) n += 1;
      }
      setTotal(n);
    } catch {
      setTotal(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void calculer();
    }, [calculer])
  );

  useEffect(() => {
    const abo = DeviceEventEmitter.addListener('COLLECTA:synchronise', () => {
      void calculer();
    });
    return () => abo.remove();
  }, [calculer]);

  return total;
}
