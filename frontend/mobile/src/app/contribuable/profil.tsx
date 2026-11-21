import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api } from '@/api';
import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';

type Profil = {
  id?: number;
  nom?: string;
  prenom?: string | null;
  email?: string;
  role?: string;
  is_active?: boolean;
  reference?: string | null;
  contribuable?: {
    reference?: string | null;
  } | null;
};

type ReponseProfil = Profil & {
  user?: Profil;
  contribuable?: {
    reference?: string;
    numero_contribuable?: string;
  };
};

export default function ProfilContribuableScreen() {
  const { logout } = useAuth();
  const { t } = useLanguage();

  const [profil, setProfil] = useState<Profil | null>(null);
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [actualisation, setActualisation] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const charger = useCallback(async (refresh = false) => {
    if (refresh) setActualisation(true);
    else setLoading(true);

    setErreur('');
    setMessage('');

    try {
      const resultat = await api<ReponseProfil>('/api/profile');
      const utilisateur = resultat.user ?? resultat;

      setProfil(utilisateur);
      setNom(utilisateur.nom ?? '');
      setPrenom(utilisateur.prenom ?? '');
      setEmail(utilisateur.email ?? '');
    } catch (e: unknown) {
      setErreur(
        e instanceof Error
          ? t(e.message)
          : t('Impossible de charger votre profil.')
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

  const envoyerDemande = async () => {
    if (!nom.trim() || !email.trim()) {
      Alert.alert(t('Champs requis'), t('Le nom et l’adresse e-mail sont obligatoires.'));
      return;
    }

    setEnvoi(true);
    setMessage('');
    setErreur('');

    try {
      const resultat = await api<{
        message?: string;
        pending_approval?: boolean;
      }>('/api/profile', {
        method: 'PUT',
        body: {
          nom: nom.trim(),
          prenom: prenom.trim() || null,
          email: email.trim(),
        },
      });

      setMessage(
        resultat.message ??
          t('Votre demande a été transmise au responsable de la commune.')
      );

      Alert.alert(
        t('Demande envoyée'),
        resultat.message ??
          t('Votre demande de modification a été transmise pour approbation.')
      );
    } catch (e: unknown) {
      const texte =
        e instanceof Error
          ? t(e.message)
          : t('Impossible d’envoyer la demande.');

      setErreur(texte);
      Alert.alert(t('Demande non envoyée'), texte);
    } finally {
      setEnvoi(false);
    }
  };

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
      <Text style={styles.titre}>{t('Mon profil')}</Text>
      <Text style={styles.intro}>
        {t('Consultez vos informations et demandez une modification si nécessaire.')}
      </Text>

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
            </View>
          )}

          {!!message && (
            <View style={styles.succes}>
              <Text style={styles.succesTexte}>{message}</Text>
            </View>
          )}

          <View style={styles.carte}>
            <Text style={styles.sousTitre}>{t('Informations du compte')}</Text>
            {!!(profil?.reference ?? profil?.contribuable?.reference) && (
              <View style={styles.role}>
                <Text style={styles.roleLabel}>{t('Référence')}</Text>
                <Text style={styles.roleValeur}>
                  {profil?.reference ?? profil?.contribuable?.reference}
                </Text>
              </View>
            )}
            {typeof profil?.is_active === 'boolean' && (
              <View style={styles.role}>
                <Text style={styles.roleLabel}>{t('Statut du compte')}</Text>
                <Text style={styles.roleValeur}>
                  {t(profil.is_active ? 'Actif' : 'Inactif')}
                </Text>
              </View>
            )}

            <Text style={styles.label}>{t('Nom')} *</Text>
            <TextInput
              style={styles.input}
              value={nom}
              onChangeText={setNom}
              placeholder={t('Votre nom')}
              autoCapitalize="words"
            />

            <Text style={styles.label}>{t('Prénom')}</Text>
            <TextInput
              style={styles.input}
              value={prenom}
              onChangeText={setPrenom}
              placeholder={t('Votre prénom')}
              autoCapitalize="words"
            />

            <Text style={styles.label}>{t('Adresse e-mail')} *</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder={t('nom@exemple.com')}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {!!profil?.role && (
              <View style={styles.role}>
                <Text style={styles.roleLabel}>{t('Type de compte')}</Text>
                <Text style={styles.roleValeur}>
                  {t(profil.role.replaceAll('_', ' '))}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.bouton, envoi && styles.boutonDesactive]}
              disabled={envoi}
              onPress={() => void envoyerDemande()}
            >
              <Text style={styles.boutonTexte}>
                {t(envoi ? 'Envoi en cours…' : 'Demander la modification')}
              </Text>
            </TouchableOpacity>

            <Text style={styles.note}>
              {t('Pour un compte contribuable, les modifications doivent être')}
              {' '}
              {t('approuvées par le responsable de la commune. Elles ne sont pas appliquées immédiatement.')}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.boutonDeconnexion}
            onPress={() =>
              Alert.alert(
                t('Déconnexion'),
                t('Voulez-vous vraiment vous déconnecter ?'),
                [
                  { text: t('Annuler'), style: 'cancel' },
                  {
                    text: t('Se déconnecter'),
                    style: 'destructive',
                    onPress: () => void logout(),
                  },
                ]
              )
            }
          >
            <Text style={styles.deconnexionTexte}>{t('Se déconnecter')}</Text>
          </TouchableOpacity>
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
  carte: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', padding: 16 },
  sousTitre: { color: '#0F172A', fontSize: 18, fontWeight: '700', marginBottom: 10 },
  label: { color: '#475569', fontSize: 13, fontWeight: '600', marginTop: 14, marginBottom: 7 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: '#0F172A' },
  role: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 12, marginTop: 16 },
  roleLabel: { color: '#64748B', fontSize: 12 },
  roleValeur: { color: '#334155', fontSize: 14, fontWeight: '600', marginTop: 4 },
  bouton: { backgroundColor: '#1D4ED8', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 20 },
  boutonDesactive: { opacity: 0.5 },
  boutonTexte: { color: '#FFFFFF', fontWeight: '700' },
  note: { color: '#64748B', fontSize: 12, lineHeight: 19, marginTop: 12 },
  erreur: { backgroundColor: '#FEE2E2', borderRadius: 12, padding: 14, marginBottom: 14 },
  erreurTexte: { color: '#991B1B', lineHeight: 20 },
  succes: { backgroundColor: '#DCFCE7', borderRadius: 12, padding: 14, marginBottom: 14 },
  succesTexte: { color: '#166534', lineHeight: 20 },
  boutonDeconnexion: { borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 18 },
  deconnexionTexte: { color: '#B91C1C', fontWeight: '700' },
});
