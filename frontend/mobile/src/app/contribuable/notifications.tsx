import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';

import { api } from '@/api';
import { useLanguage } from '@/i18n';

type NotificationData = {
  title?: string;
  message?: string;
  type?: string;
};

type NotificationItem = {
  id: string;
  data?: NotificationData;
  title?: string;
  titre?: string;
  message?: string;
  contenu?: string;
  type?: string;
  lu?: boolean | number;
  lue?: boolean | number;
  read_at?: string | null;
  created_at?: string;
};

type ReponseNotifications =
  | NotificationItem[]
  | { data?: NotificationItem[] };

const TYPES_NOTIFICATION: Record<string, string> = {
  'App\\Notifications\\ContribuableChangeNotification': 'Demande de modification',
  'App\\Notifications\\ExonerationNotification': 'Demande d’exonération',
  'App\\Notifications\\CashPaymentNotification': 'Paiement en espèces',
  'App\\Notifications\\ObligationGeneratedNotification': 'Obligation fiscale',
  'App\\Notifications\\UserLoginNotification': 'Connexion au compte',
  'App\\Notifications\\SyncCompletedNotification': 'Synchronisation',
  'payment.cash.collection_recorded': 'Encaissement en attente de virement',
  'payment.cash.validation_requested': 'Virement à valider',
  'payment.cash.validated': 'Paiement en espèces validé',
  'payment.cash.rejected': 'Paiement en espèces refusé',
  'obligation.overdue': 'Obligation fiscale en retard',
  'obligation.upcoming_due': 'Nouvelle obligation fiscale',
  'user.login': 'Connexion au compte',
};

const estLue = (n: NotificationItem) =>
  Boolean(n.lu ?? n.lue ?? n.read_at);

export default function NotificationsScreen() {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actualisation, setActualisation] = useState(false);
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState<string | null>(null);

  const charger = useCallback(async (rafraichir = false) => {
    if (rafraichir) setActualisation(true);
    else setLoading(true);

    setErreur('');

    try {
      const resultat = await api<ReponseNotifications>('/api/notifications');
      const liste = Array.isArray(resultat) ? resultat : resultat.data ?? [];
      setNotifications(liste);
    } catch (e: unknown) {
      setErreur(
        e instanceof Error
          ? t(e.message)
          : t('Impossible de charger les notifications.')
      );
    } finally {
      setLoading(false);
      setActualisation(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const marquerCommeLue = async (notification: NotificationItem) => {
    if (estLue(notification)) return;

    setEnCours(notification.id);

    try {
      await api(`/api/notifications/${notification.id}/read`, {
        method: 'PATCH',
      });

      setNotifications((ancienne) =>
        ancienne.map((n) =>
          n.id === notification.id
            ? { ...n, lu: true, lue: true }
            : n
        )
      );
    } catch (e: unknown) {
      Alert.alert(
        'Action impossible',
        e instanceof Error
          ? e.message
          : t('La notification n’a pas pu être marquée comme lue.')
      );
    } finally {
      setEnCours(null);
    }
  };

  const nonLues = notifications.filter((n) => !estLue(n)).length;

  return (
    <ScrollView
      style={styles.fond}
      contentContainerStyle={styles.page}
      refreshControl={
        <RefreshControl
          refreshing={actualisation}
          onRefresh={() => void charger(true)}
        />
      }
    >
      <Text style={styles.titre}>{t('Mes notifications')}</Text>
      <Text style={styles.intro}>
        {t('Retrouvez les informations et les mises à jour liées à votre espace contribuable.')}
      </Text>

      {!loading && !erreur && (
        <View style={styles.resume}>
          <Text style={styles.resumeNombre}>{nonLues}</Text>
          <Text style={styles.resumeTexte}>{t('notification(s) non lue(s)')}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563EB"
          style={styles.chargement}
        />
      ) : (
        <>
          {!!erreur && (
            <View style={styles.erreur}>
              <Text style={styles.erreurTexte}>{erreur}</Text>
              <Text
                style={styles.lien}
                onPress={() => void charger()}
              >
                {t('Réessayer')}
              </Text>
            </View>
          )}

          {!erreur && notifications.length === 0 && (
            <View style={styles.carte}>
              <Text style={styles.vide}>
                {t('Vous n’avez aucune notification pour le moment.')}
              </Text>
            </View>
          )}

          {!erreur &&
            notifications.map((notification) => {
              const lue = estLue(notification);
              const type = notification.data?.type ?? notification.type ?? '';
              const typeLisible =
                TYPES_NOTIFICATION[type] ??
                (type.startsWith('App\\Notifications\\') ? '' : type);
              const titre =
                notification.data?.title ||
                notification.title ||
                notification.titre ||
                typeLisible ||
                t('Notification');
              const message =
                notification.data?.message ||
                notification.message ||
                notification.contenu ||
                t('Aucun détail supplémentaire.');

              return (
                <View
                  key={notification.id}
                  style={[styles.carte, !lue && styles.carteNonLue]}
                >
                  <View style={styles.entete}>
                    <Text style={styles.notificationTitre}>
                      {t(titre)}
                    </Text>
                    <View style={[styles.badge, lue ? styles.badgeLue : styles.badgeNonLue]}>
                      <Text style={[styles.badgeTexte, !lue && styles.badgeTexteNonLue]}>
                        {t(lue ? 'Lue' : 'Non lue')}
                      </Text>
                    </View>
                  </View>

                  {!!typeLisible && (
                    <Text style={styles.type}>{t(typeLisible)}</Text>
                  )}

                  <Text style={styles.message}>
                    {t(message)}
                  </Text>

                  {!!notification.created_at && (
                    <Text style={styles.date}>
                      {notification.created_at.replace('T', ' ').slice(0, 16)}
                    </Text>
                  )}

                  {!lue && (
                    <TouchableOpacity
                      style={styles.bouton}
                      disabled={enCours === notification.id}
                      onPress={() => void marquerCommeLue(notification)}
                    >
                      <Text style={styles.boutonTexte}>
                        {enCours === notification.id
                          ? t('Mise à jour…')
                          : t('Marquer comme lue')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#F8FAFC' },
  page: { padding: 18, paddingBottom: 36 },
  titre: { color: '#0F172A', fontSize: 24, fontWeight: '700', marginTop: 8 },
  intro: { color: '#64748B', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  chargement: { marginTop: 40 },
  resume: { backgroundColor: '#DBEAFE', borderRadius: 12, padding: 16, marginBottom: 16 },
  resumeNombre: { color: '#1D4ED8', fontSize: 24, fontWeight: '700' },
  resumeTexte: { color: '#1E40AF', fontSize: 13, marginTop: 3 },
  carte: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', padding: 16, marginBottom: 12 },
  carteNonLue: { borderColor: '#93C5FD' },
  entete: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  notificationTitre: { flex: 1, color: '#0F172A', fontSize: 16, fontWeight: '700' },
  badge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 },
  badgeLue: { backgroundColor: '#F1F5F9' },
  badgeNonLue: { backgroundColor: '#DBEAFE' },
  badgeTexte: { color: '#64748B', fontSize: 11, fontWeight: '600' },
  badgeTexteNonLue: { color: '#1D4ED8' },
  type: { color: '#64748B', fontSize: 12, marginTop: 8 },
  message: { color: '#334155', fontSize: 14, lineHeight: 21, marginTop: 10 },
  date: { color: '#94A3B8', fontSize: 12, marginTop: 12 },
  bouton: { alignSelf: 'flex-start', backgroundColor: '#1D4ED8', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9, marginTop: 14 },
  boutonTexte: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  vide: { color: '#64748B', lineHeight: 21 },
  erreur: { backgroundColor: '#FEE2E2', borderRadius: 12, padding: 14, marginBottom: 14 },
  erreurTexte: { color: '#991B1B' },
  lien: { color: '#1D4ED8', fontWeight: '700', marginTop: 8 },
});
