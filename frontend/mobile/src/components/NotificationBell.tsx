import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Bell,
  Check,
  CheckCheck,
  CircleAlert,
  CreditCard,
  FileText,
  RefreshCw,
  X,
} from 'lucide-react-native';

import { api } from '@/api';
import { useAuth } from '@/auth';
import { localeForLanguage, useLanguage } from '@/i18n';

type NotificationData = {
  title?: string;
  message?: string;
  type?: string;
  montant_du?: number | string;
  date_echeance?: string | null;
};

type NotificationItem = {
  id: string;
  data?: NotificationData;
  title?: string;
  titre?: string;
  message?: string;
  contenu?: string;
  type?: string;
  read_at?: string | null;
  created_at?: string;
};

type NotificationPage =
  | NotificationItem[]
  | { data?: NotificationItem[] };

type Filtre = 'toutes' | 'non_lues' | 'systeme';

const typeNotification = (notification: NotificationItem) =>
  (notification.data?.type ?? notification.type ?? '').toLocaleLowerCase();

const notificationSysteme = (notification: NotificationItem) => {
  const type = typeNotification(notification);
  return type.includes('sync') || type.includes('login') || type.includes('system');
};

const iconeNotification = (notification: NotificationItem) => {
  const type = typeNotification(notification);
  if (type.includes('payment') || type.includes('cash')) return CreditCard;
  if (type.includes('obligation')) return FileText;
  if (type.includes('exoneration')) return CircleAlert;
  if (type.includes('sync')) return RefreshCw;
  return Bell;
};

function dateNotification(value: string | undefined, locale: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString(locale, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NotificationBell() {
  const { agent, permissions } = useAuth();
  const { language, t } = useLanguage();
  const autorise = Boolean(agent && permissions.includes('notifications.view'));
  const [ouverte, setOuverte] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [nonLues, setNonLues] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('toutes');
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState<string | null>(null);
  const [toutMarquer, setToutMarquer] = useState(false);

  const chargerNombre = useCallback(async () => {
    if (!autorise) return;

    try {
      const resultat = await api<{ count: number }>('/api/notifications/unread-count');
      setNonLues(Math.max(0, Number(resultat.count) || 0));
    } catch (error: unknown) {
      console.warn(
        '[Notifications] Impossible de charger le nombre non lu :',
        error instanceof Error ? error.message : error
      );
    }
  }, [autorise]);

  const chargerNotifications = useCallback(async () => {
    setChargement(true);
    setErreur('');

    try {
      const resultat = await api<NotificationPage>('/api/notifications?page=1');
      const liste = Array.isArray(resultat) ? resultat : resultat.data;
      if (!Array.isArray(liste)) {
        throw new Error(t('La réponse des notifications est invalide.'));
      }

      setNotifications(liste);
      await chargerNombre();
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : t('Impossible de charger les notifications.');
      setErreur(t(message));
    } finally {
      setChargement(false);
    }
  }, [chargerNombre, t]);

  useEffect(() => {
    if (!autorise) return;
    const chargementInitial = setTimeout(() => void chargerNombre(), 0);
    const intervalle = setInterval(() => void chargerNombre(), 60000);
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') void chargerNombre();
    });

    return () => {
      clearTimeout(chargementInitial);
      clearInterval(intervalle);
      abonnement.remove();
    };
  }, [autorise, chargerNombre, agent?.id]);

  const ouvrir = () => {
    setOuverte(true);
    setFiltre('toutes');
    void chargerNotifications();
  };

  const marquerCommeLue = async (notification: NotificationItem) => {
    if (notification.read_at || enCours === notification.id) return;
    setEnCours(notification.id);
    setErreur('');

    try {
      await api(`/api/notifications/${encodeURIComponent(notification.id)}/read`, {
        method: 'PATCH',
      });
      setNotifications((actuelles) =>
        actuelles.map((item) =>
          item.id === notification.id
            ? { ...item, read_at: new Date().toISOString() }
            : item
        )
      );
      setNonLues((valeur) => valeur === null ? null : Math.max(0, valeur - 1));
    } catch (error: unknown) {
      setErreur(
        error instanceof Error
          ? t(error.message)
          : t('Impossible de marquer la notification comme lue.')
      );
    } finally {
      setEnCours(null);
    }
  };

  const marquerToutLu = async () => {
    if (!nonLues || toutMarquer) return;
    setToutMarquer(true);
    setErreur('');

    try {
      await api('/api/notifications/read-all', { method: 'PATCH' });
      const luAt = new Date().toISOString();
      setNotifications((actuelles) =>
        actuelles.map((item) => item.read_at ? item : { ...item, read_at: luAt })
      );
      setNonLues(0);
    } catch (error: unknown) {
      setErreur(
        error instanceof Error
          ? t(error.message)
          : t('Impossible de marquer toutes les notifications comme lues.')
      );
    } finally {
      setToutMarquer(false);
    }
  };

  if (!autorise) return null;

  const notificationsFiltrees = notifications.filter((notification) => {
    if (filtre === 'non_lues') return !notification.read_at;
    if (filtre === 'systeme') return notificationSysteme(notification);
    return true;
  });
  const totalNonLues = nonLues ??
    notifications.filter((notification) => !notification.read_at).length;
  const locale = localeForLanguage(language);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('Notifications')}${totalNonLues ? `, ${totalNonLues} ${t('non lues')}` : ''}`}
        accessibilityState={{ expanded: ouverte }}
        onPress={ouvrir}
        style={styles.boutonCloche}
      >
        <Bell color="#334155" size={20} strokeWidth={1.8} />
        {totalNonLues > 0 && (
          <View style={styles.badgeNombre}>
            <Text style={styles.badgeTexte}>
              {totalNonLues > 99 ? '99+' : totalNonLues}
            </Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={ouverte}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOuverte(false)}
      >
        <View style={styles.fondModal}>
          <Pressable
            accessibilityLabel={t('Fermer les notifications')}
            style={StyleSheet.absoluteFill}
            onPress={() => setOuverte(false)}
          />
          <Animated.View
            entering={FadeInDown.duration(260)}
            style={styles.fenetre}
          >
            <View style={styles.enteteModal}>
              <View style={styles.iconeEntete}>
                <Bell color="#FFFFFF" size={19} />
              </View>
              <View style={styles.titresModal}>
                <Text style={styles.titreModal}>{t('Notifications')}</Text>
                <Text style={styles.sousTitreModal}>
                  {totalNonLues} {t('notification(s) non lue(s)')}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Fermer les notifications')}
                onPress={() => setOuverte(false)}
                style={styles.boutonFermer}
              >
                <X color="#FFFFFF" size={20} />
              </Pressable>
            </View>

            <View style={styles.barreOutils}>
              <View style={styles.filtres}>
                {([
                  ['toutes', 'Toutes'],
                  ['non_lues', 'Non lues'],
                  ['systeme', 'Système'],
                ] as const).map(([valeur, libelle]) => (
                  <Pressable
                    key={valeur}
                    accessibilityRole="button"
                    accessibilityState={{ selected: filtre === valeur }}
                    onPress={() => setFiltre(valeur)}
                    style={[styles.filtre, filtre === valeur && styles.filtreActif]}
                  >
                    <Text style={[styles.filtreTexte, filtre === valeur && styles.filtreTexteActif]}>
                      {t(libelle)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {totalNonLues > 0 && (
                <Pressable
                  accessibilityRole="button"
                  disabled={toutMarquer}
                  onPress={() => void marquerToutLu()}
                  style={styles.boutonToutLire}
                >
                  {toutMarquer ? (
                    <ActivityIndicator size="small" color="#1D4ED8" />
                  ) : (
                    <CheckCheck color="#1D4ED8" size={16} />
                  )}
                  <Text style={styles.boutonToutLireTexte}>{t('Tout lire')}</Text>
                </Pressable>
              )}
            </View>

            {!!erreur && <Text style={styles.erreur}>{erreur}</Text>}

            {chargement ? (
              <View style={styles.etatVide}>
                <ActivityIndicator color="#1D4ED8" />
                <Text style={styles.etatTexte}>{t('Chargement des notifications…')}</Text>
              </View>
            ) : notificationsFiltrees.length === 0 ? (
              <View style={styles.etatVide}>
                <Bell color="#94A3B8" size={22} />
                <Text style={styles.etatTexte}>
                  {filtre === 'non_lues'
                    ? t('Aucune notification non lue.')
                    : t('Vous n’avez aucune notification pour le moment.')}
                </Text>
              </View>
            ) : (
              <ScrollView
                style={styles.liste}
                contentContainerStyle={styles.contenuListe}
                keyboardShouldPersistTaps="handled"
              >
                {notificationsFiltrees.map((notification) => {
                  const lue = Boolean(notification.read_at);
                  const Icone = iconeNotification(notification);
                  const titre =
                    notification.data?.title ||
                    notification.title ||
                    notification.titre ||
                    t('Notification');
                  const message =
                    notification.data?.message ||
                    notification.message ||
                    notification.contenu;
                  const date = dateNotification(notification.created_at, locale);
                  const montant = notification.data?.montant_du;
                  const echeance = notification.data?.date_echeance;

                  return (
                    <View
                      key={notification.id}
                      style={[styles.element, !lue && styles.elementNonLu]}
                    >
                      <View style={[styles.iconeElement, !lue && styles.iconeElementNonLu]}>
                        <Icone color={lue ? '#64748B' : '#1D4ED8'} size={17} />
                      </View>
                      <View style={styles.contenuElement}>
                        <View style={styles.ligneTitre}>
                          <Text style={styles.titreElement} numberOfLines={2}>
                            {t(titre)}
                          </Text>
                          {!lue && <View style={styles.pointNonLu} />}
                        </View>
                        {!!message && (
                          <Text style={styles.messageElement} numberOfLines={3}>
                            {t(message)}
                          </Text>
                        )}
                        <View style={styles.metaElement}>
                          {!!date && <Text style={styles.metaTexte}>{date}</Text>}
                          {echeance && (
                            <Text style={styles.metaTexte}>
                              {t('Échéance :')} {echeance}
                            </Text>
                          )}
                          {montant !== undefined && (
                            <Text style={styles.metaTexte}>
                              {t('Montant dû :')} {Math.round(Number(montant) || 0).toLocaleString(locale)} Ar
                            </Text>
                          )}
                        </View>
                        {!lue && (
                          <Pressable
                            accessibilityRole="button"
                            disabled={enCours === notification.id}
                            onPress={() => void marquerCommeLue(notification)}
                            style={styles.boutonLire}
                          >
                            {enCours === notification.id ? (
                              <ActivityIndicator size="small" color="#1D4ED8" />
                            ) : (
                              <Check color="#1D4ED8" size={14} />
                            )}
                            <Text style={styles.boutonLireTexte}>{t('Marquer comme lue')}</Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  boutonCloche: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  badgeNombre: {
    position: 'absolute',
    top: -4,
    right: -5,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  badgeTexte: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  fondModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
  },
  fenetre: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '84%',
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    backgroundColor: '#FFFFFF',
    elevation: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  enteteModal: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: '#1D4ED8',
    borderBottomWidth: 1,
    borderBottomColor: '#3B82F6',
  },
  iconeEntete: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  titresModal: { flex: 1 },
  titreModal: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  sousTitreModal: { color: '#DBEAFE', fontSize: 11, marginTop: 3 },
  boutonFermer: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  barreOutils: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filtres: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  filtre: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 9,
  },
  filtreActif: { backgroundColor: '#EFF6FF' },
  filtreTexte: { color: '#64748B', fontSize: 11, fontWeight: '600' },
  filtreTexteActif: { color: '#1D4ED8' },
  boutonToutLire: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    borderRadius: 8,
  },
  boutonToutLireTexte: { color: '#1D4ED8', fontSize: 10, fontWeight: '700' },
  erreur: {
    marginHorizontal: 12,
    marginTop: 10,
    padding: 10,
    borderRadius: 9,
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
    fontSize: 12,
  },
  liste: { flexShrink: 1 },
  contenuListe: { paddingBottom: 8 },
  etatVide: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 22,
  },
  etatTexte: { color: '#64748B', fontSize: 13, textAlign: 'center', lineHeight: 19 },
  element: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  elementNonLu: { backgroundColor: '#FBFDFF' },
  iconeElement: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
  },
  iconeElementNonLu: { backgroundColor: '#EFF6FF' },
  contenuElement: { flex: 1, minWidth: 0 },
  ligneTitre: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  titreElement: { flex: 1, color: '#0F172A', fontSize: 13, fontWeight: '700', lineHeight: 18 },
  pointNonLu: { width: 7, height: 7, marginTop: 5, borderRadius: 4, backgroundColor: '#2563EB' },
  messageElement: { color: '#475569', fontSize: 12, lineHeight: 17, marginTop: 4 },
  metaElement: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 7 },
  metaTexte: { color: '#94A3B8', fontSize: 10 },
  boutonLire: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingVertical: 3,
  },
  boutonLireTexte: { color: '#1D4ED8', fontSize: 10, fontWeight: '700' },
});
