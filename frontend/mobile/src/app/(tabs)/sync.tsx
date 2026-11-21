import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { DeviceEventEmitter } from 'react-native';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { synchroniserOperations } from '@/offline/sync';
import {
  lireFile,
  OperationHorsLigne,
} from '@/offline/queue';
import { localeForLanguage, useLanguage } from '@/i18n';

export default function SyncScreen() {
  const { t, language } = useLanguage();
  const [operations, setOperations] = useState<OperationHorsLigne[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [erreurSync, setErreurSync] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');

    try {
      const file = await lireFile();
      setOperations(file);
    } catch (e) {
      setErreur(
        e instanceof Error
          ? t(e.message)
          : t('Impossible de lire les opérations locales.')
      );
    } finally {
      setChargement(false);
    }
  }, [t]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'COLLECTA:erreur-synchronisation',
      (detail: { operationId?: string; message?: string }) => {
        setErreurSync(
          `${t('Opération')} ${detail.operationId ?? t('inconnue')} : ${t(detail.message ?? 'Erreur inconnue')}`
        );
      }
    );
    return () => subscription.remove();
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const actualiser = async () => {
    setErreurSync('');
    setChargement(true);
    try {
      await synchroniserOperations();
    } finally {
      await charger();
    }
  };

  const afficherDate = (date: string) => {
    const valeur = new Date(date);
    return Number.isNaN(valeur.getTime())
      ? date
      : valeur.toLocaleString(localeForLanguage(language));
  };

  const afficherType = (type: 'controle' | 'paiement') =>
    type === 'controle' ? t('Contrôle') : t('Paiement');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t('Synchronisation')}</Text>

      <Text style={styles.count}>
        {operations.length} {t('opération(s) en attente')}
      </Text>

      <Text style={styles.muted}>
        {t('Les opérations enregistrées hors ligne apparaissent ici jusqu’à leur synchronisation avec le serveur.')}
      </Text>

      <View style={styles.refresh}>
        <Text
          onPress={actualiser}
          style={styles.refreshText}
        >
          {t('Actualiser')}
        </Text>
      </View>

      {chargement && <ActivityIndicator size="large" />}

      {!!erreur && <Text style={styles.error}>{erreur}</Text>}
      {!!erreurSync && <Text style={styles.error}>{erreurSync}</Text>}

      {!chargement && !erreur && operations.length === 0 && (
        <Text style={styles.muted}>
          {t("Aucune opération en attente d'envoi au serveur.")}
        </Text>
      )}

      {!chargement &&
        operations.map((operation) => (
          <View key={operation.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {afficherType(operation.type)} {t('hors ligne')}
            </Text>

            {operation.type === 'controle' ? (
              <>
                <Text>
                  {t('Code QR')} : {operation.donnees.qr_code || t('Non renseigné')}
                </Text>
                <Text>
                  {t('Résultat')} : {t(operation.donnees.statut || operation.donnees.resultat || 'Non renseigné')}
                </Text>
                <Text>
                  {t('Observation')} : {operation.donnees.observation || t('Aucune')}
                </Text>
              </>
            ) : (
              <>
                <Text>
                  {t('Obligation ID')} : {operation.donnees.obligation_id ?? t('Non renseignée')}
                </Text>
                <Text>{t('ID opération')} : {operation.id}</Text>
                <Text>
                  {t('Montant')} : {operation.donnees.montant ?? t('Non renseigné')} Ar
                </Text>
                <Text>
                  {t('Moyen')} : {operation.donnees.moyen ? t(operation.donnees.moyen) : t('Non renseigné')}
                </Text>
              </>
            )}

            <Text>
              {t('Enregistré le')} : {afficherDate(operation.donnees.effectue_at)}
            </Text>

            <Text style={styles.pending}>
              {operation.statut === 'erreur'
                ? t('Échec de synchronisation')
                : t('En attente de synchronisation')}
            </Text>
          </View>
        ))}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 12,
    flexGrow: 1,
    backgroundColor: '#EFF6FF',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  count: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  muted: {
    color: '#64748B',
  },
  refresh: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E3A8A',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  refreshText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    gap: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  pending: {
    color: '#956B12',
    fontWeight: '700',
  },
  error: {
    color: '#C0392B',
  },
});
