import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import LogoCollecta from '@/offline/LogoCollecta';

const BLEU = '#1D4ED8';
const BLEU_CLAIR = '#EFF6FF';
const BORDURE = '#CBD5E1';

export default function LoginScreen() {
  const { t } = useLanguage();
  const { agent, loading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [champ, setChamp] = useState<'email' | 'password' | null>(null);
  const [voirMotDePasse, setVoirMotDePasse] = useState(false);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={BLEU} />
      </View>
    );
  }

  if (agent) return <Redirect href={(agent.role === 'contribuables' ? '/contribuable' : '/') as any} />;

  const submit = async () => {
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (e: any) {
      setError(t(e?.message ?? 'Erreur de connexion.'));
    } finally {
      setSubmitting(false);
    }
  };

  const ouvrirMotDePasseOublie = () => {
    setForgotEmail(email.trim());
    setForgotMessage('');
    setForgotError('');
    setForgotVisible(true);
  };

  const fermerMotDePasseOublie = () => {
    setForgotVisible(false);
    setForgotMessage('');
    setForgotError('');
  };

  const demanderReinitialisation = async () => {
    const adresse = forgotEmail.trim();
    if (!adresse) {
      setForgotError(t('Veuillez saisir votre adresse e-mail.'));
      return;
    }

    setForgotError('');
    setForgotMessage('');
    setForgotBusy(true);

    try {
      const response = await api<{ message: string }>('/api/forgot-password', {
        method: 'POST',
        body: { email: adresse },
        auth: false,
      });
      setForgotMessage(t(response.message));
    } catch (caughtError) {
      setForgotError(
        caughtError instanceof ApiError && caughtError.status >= 500
          ? t('La demande n’a pas pu être envoyée. Réessayez plus tard.')
          : caughtError instanceof Error
            ? t(caughtError.message)
            : t('La demande n’a pas pu être envoyée. Réessayez plus tard.'),
      );
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <LogoCollecta taille={76} />
          
          <View style={styles.formulaire}>
            <Text style={styles.label}>{t('Email')}</Text>
            <TextInput
              style={[styles.input, champ === 'email' && styles.inputActif]}
              placeholder={t('Votre email')}
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              onFocus={() => setChamp('email')}
              onBlur={() => setChamp(null)}
            />

            <Text style={styles.label}>{t('Mot de passe')}</Text>
            <View
              style={[
                styles.input,
                styles.ligneMotDePasse,
                champ === 'password' && styles.inputActif,
              ]}
            >
              <TextInput
                style={styles.champMotDePasse}
                placeholder={t('Votre mot de passe')}
                placeholderTextColor="#94A3B8"
                secureTextEntry={!voirMotDePasse}
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setChamp('password')}
                onBlur={() => setChamp(null)}
              />
              <Pressable onPress={() => setVoirMotDePasse((v) => !v)} hitSlop={8}>
                <Text style={styles.afficher}>
                  {t(voirMotDePasse ? 'Masquer' : 'Afficher')}
                </Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={ouvrirMotDePasseOublie}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotLinkText}>{t('Mot de passe oublié ?')}</Text>
            </Pressable>

            {error !== '' && (
              <View style={styles.erreurBox}>
                <Text style={styles.erreurTexte}>{error}</Text>
              </View>
            )}

            <Pressable
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={submit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{t('Se connecter')}</Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.pied}>{t('Une fiscalité locale transparente et rapide.')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={fermerMotDePasseOublie}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{t('Mot de passe oublié ?')}</Text>
              <Text style={styles.modalDescription}>
                {t('Une demande sera envoyée à l’administrateur. Après approbation, un lien sera envoyé à cette adresse.')}
              </Text>

              {forgotMessage ? (
                <View style={styles.modalSuccess} accessibilityRole="alert">
                  <Text style={styles.modalSuccessText}>{forgotMessage}</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.label}>{t('Adresse e-mail')}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder={t('Votre email')}
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    returnKeyType="send"
                    value={forgotEmail}
                    onChangeText={setForgotEmail}
                    onSubmitEditing={() => void demanderReinitialisation()}
                    accessibilityLabel={t('Adresse e-mail')}
                  />
                  {forgotError !== '' && (
                    <View style={styles.erreurBox} accessibilityRole="alert">
                      <Text style={styles.erreurTexte}>{forgotError}</Text>
                    </View>
                  )}
                  <Pressable
                    style={[styles.button, forgotBusy && styles.buttonDisabled]}
                    onPress={() => void demanderReinitialisation()}
                    disabled={forgotBusy}
                  >
                    {forgotBusy ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.buttonText}>{t('Envoyer la demande')}</Text>
                    )}
                  </Pressable>
                </>
              )}

              <Pressable
                accessibilityRole="button"
                onPress={fermerMotDePasseOublie}
                style={styles.modalCancel}
              >
                <Text style={styles.modalCancelText}>
                  {t(forgotMessage ? 'Fermer' : 'Annuler')}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F0F0' },
  safeArea: { flex: 1, backgroundColor: '#F0F0F0' },
  content: {
    backgroundColor: '#F0F0F0',
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: BLEU,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoLettre: { color: '#fff', fontSize: 40, fontWeight: '800' },
  logoCadre: { width: 88, height: 88, borderRadius: 18, overflow: 'hidden', marginBottom: 16 },
  logoPhoto: { position: 'absolute', width: 348, height: 301, left: -56, top: -96 },
  titre: { fontSize: 30, fontWeight: '800', color: BLEU, letterSpacing: 2 },
  sousTitre: { color: '#64748B', marginTop: 4, marginBottom: 28 },
  formulaire: { width: '100%', gap: 6 },
  label: { fontWeight: '600', color: '#1E293B', marginTop: 8 },
  input: {
    borderWidth: 1.5,
    borderColor: BORDURE,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
    color: '#0F172A',
    fontSize: 16,
  },
  inputActif: { borderColor: BLEU, backgroundColor: BLEU_CLAIR },
  ligneMotDePasse: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 0,
  },
  champMotDePasse: { flex: 1, paddingVertical: 12, fontSize: 16, color: '#0F172A' },
  afficher: { color: BLEU, fontWeight: '600', marginLeft: 8 },
  erreurBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  erreurTexte: { color: '#B91C1C' },
  button: {
    backgroundColor: BLEU,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  forgotLink: { alignSelf: 'flex-end', paddingVertical: 8 },
  forgotLinkText: { color: BLEU, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  modalScrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 22,
    borderRadius: 18,
    backgroundColor: '#fff',
    gap: 8,
  },
  modalTitle: { color: '#0F172A', fontSize: 22, fontWeight: '800' },
  modalDescription: { color: '#64748B', lineHeight: 20, marginBottom: 8 },
  modalSuccess: { borderRadius: 10, padding: 12, backgroundColor: '#ECFDF5' },
  modalSuccessText: { color: '#166534', lineHeight: 20 },
  modalCancel: { alignItems: 'center', paddingVertical: 10 },
  modalCancelText: { color: '#64748B', fontWeight: '600' },
  pied: { color: '#94A3B8', fontSize: 12, marginTop: 28, textAlign: 'center' },
});
