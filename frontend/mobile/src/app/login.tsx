import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
    padding: 24,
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
  pied: { color: '#94A3B8', fontSize: 12, marginTop: 28, textAlign: 'center' },
});
