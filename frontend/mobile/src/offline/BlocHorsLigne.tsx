import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, Text, View } from 'react-native';
import { lireDonneesHorsLigne } from '@/offline/telechargement';
import { useLanguage } from '@/i18n';

export default function BlocHorsLigne({ afficherZone = true, afficherLien = true }: { afficherZone?: boolean; afficherLien?: boolean }) {
  const { t } = useLanguage();
  const [zone, setZone] = useState('');

  const charger = useCallback(() => {
    lireDonneesHorsLigne().then((d) => {
      const noms = (d?.zones ?? []).map((z) => z.nom ?? `${t('Zone')} ${z.id}`).join(', ');
      setZone(noms || t('à définir'));
    });
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  useEffect(() => {
    const abo = DeviceEventEmitter.addListener('COLLECTA:synchronise', charger);
    return () => abo.remove();
  }, [charger]);

  return (
    <View>
      {afficherZone && <Text style={{ color: '#64748B' }}>{t('Zone')} : {zone || t('à définir')}</Text>}
      {afficherLien && (
        <Link href="/hors-ligne" asChild>
          <Pressable>
            <Text style={{ color: '#1D4ED8', fontWeight: '600', marginTop: 4 }}>
              {t('Données hors ligne')} ›
            </Text>
          </Pressable>
        </Link>
      )}
    </View>
  );
}
