import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiError } from '@/api';
import { ajouterOperation } from '@/offline/queue';
import { useAuth } from '@/auth';
import { lireDonneesHorsLigne } from '@/offline/telechargement';
import { localeForLanguage, useLanguage } from '@/i18n';

export default function ControlesScreen() {
  const router = useRouter();
  const { agent } = useAuth();
  const { t, language } = useLanguage();
  const [zone, setZone] = useState('-');
  const [maintenant] = useState(() => new Date());
  useEffect(() => {
    lireDonneesHorsLigne().then((d) => {
      const noms = (d?.zones ?? []).map((z) => z.nom ?? `${t('Zone')} ${z.id}`).join(', ');
      if (noms) setZone(noms);
    });
  }, [t]);
  const [enCours, setEnCours] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const observationFocused = useRef(false);
  const { contribuableId, code, nom, reference } = useLocalSearchParams<{
    contribuableId: string;
    code: string;
    nom: string;
    reference: string;
  }>();

  const [resultat, setResultat] = useState<
    'conforme' | 'paiement_a_effectuer' | 'retard' | 'non_identifie' | 'anomalie'
  >('conforme');
  const [observation, setObservation] = useState('');

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (observationFocused.current) {
        requestAnimationFrame(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        });
      }
    });

    return () => subscription.remove();
  }, []);

  const resultats: {
    valeur: 'conforme' | 'paiement_a_effectuer' | 'retard' | 'non_identifie' | 'anomalie';
    libelle: string;
  }[] = [
    { valeur: 'conforme', libelle: t('Conforme') },
    { valeur: 'paiement_a_effectuer', libelle: t('Paiement à effectuer') },
    { valeur: 'retard', libelle: t('En retard') },
    { valeur: 'non_identifie', libelle: t('Non identifié') },
    { valeur: 'anomalie', libelle: t('Anomalie') },
  ];

  const enregistrer = async () => {
    const codeQR = Array.isArray(code) ? code[0] : code;

    if (!codeQR || !codeQR.trim()) {
      Alert.alert(
        t('Code QR manquant'),
        t('Retournez à la fiche du contribuable et rescanez son QR code.')
      );
      return;
    }

    // UUID v4, sans dépendance supplémentaire.
    const uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.floor(Math.random() * 16);
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });

    const statut = resultat;

    const donnees = {
      client_operation_id: uuid,
      qr_code: codeQR.trim(),
      statut,
      observation: observation.trim() || null,
      effectue_at: new Date().toISOString(),
    };

    setEnCours(true);

    try {
      await api('/api/controles', {
        method: 'POST',
        body: donnees,
      });

      Alert.alert(
        t('Succès'),
        t('Le contrôle a été enregistré sur le serveur.'),
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) {
        try {
          await ajouterOperation({
            id: uuid,
            type: 'controle',
            donnees,
            statut: 'en_attente',
            tentatives: 0,
          });

          Alert.alert(
            t('Contrôle enregistré localement'),
            t('Le contrôle est conservé sur ce téléphone et sera synchronisé lorsque la connexion sera rétablie.'),
            [{ text: 'OK', onPress: () => router.back() }]
          );
        } catch {
          Alert.alert(
            t('Erreur'),
            t('Impossible de sauvegarder le contrôle sur le téléphone. Ne quittez pas cet écran avant d’avoir réessayé.')
          );
        }
      } else {
        Alert.alert(
          t('Erreur'),
          e instanceof Error ? t(e.message) : t('Impossible d’enregistrer le contrôle.')
        );
      }
    } finally {
      setEnCours(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <Text style={styles.title}>{t('Enregistrer un contrôle')}</Text>

        <View style={styles.card}>
          <Text style={styles.label}>{t('Contribuable')}</Text>
          <Text style={styles.name}>{nom || t('Aucun nom')}</Text>
          <Text style={styles.muted}>{t('Référence')} : {reference || '-'}</Text>
          <Text style={styles.muted}>
            {t('Date/heure')} : {maintenant.toLocaleString(localeForLanguage(language))}
          </Text>
          <Text style={styles.muted}>
            {t('Agent')} : {agent ? ((agent.prenom ?? '') + ' ' + agent.nom).trim() : '-'}
          </Text>
          <Text style={styles.muted}>{t('Zone')} : {zone}</Text>
        </View>

        <Text style={styles.label}>{t('Résultat du contrôle')}</Text>

        {resultats.map((item) => (
          <Pressable
            key={item.valeur}
            style={[
              styles.option,
              resultat === item.valeur && styles.optionSelected,
            ]}
            onPress={() => setResultat(item.valeur)}
          >
            <Text
              style={[
                styles.optionText,
                resultat === item.valeur && styles.optionTextSelected,
              ]}
            >
              {resultat === item.valeur ? '● ' : '○ '}
              {item.libelle}
            </Text>
          </Pressable>
        ))}

        <Text style={styles.label}>{t('Observation (facultative)')}</Text>
        <TextInput
          style={styles.input}
          value={observation}
          onChangeText={setObservation}
          placeholder={t('Ajouter une observation...')}
          accessibilityLabel={t('Observation (facultative)')}
          onFocus={() => {
            observationFocused.current = true;
          }}
          onBlur={() => {
            observationFocused.current = false;
          }}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Pressable
          style={styles.button}
          onPress={enregistrer}
          disabled={enCours}
        >
          <Text style={styles.buttonText}>
            {t(enCours ? 'Enregistrement...' : 'Enregistrer le contrôle')}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    padding: 20,
    gap: 12,
    backgroundColor: '#EFF6FF',
    flexGrow: 1,
  },
  title: {
    color: '#1E3A8A',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    gap: 5,
    marginBottom: 8,
  },
  label: {
    color: '#1E3A8A',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
  },
  muted: {
    color: '#64748B',
  },
  option: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 14,
  },
  optionSelected: {
    borderColor: '#1E3A8A',
    backgroundColor: '#DBEAFE',
  },
  optionText: {
    color: '#1E293B',
    fontSize: 15,
  },
  optionTextSelected: {
    color: '#1E3A8A',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#1E3A8A',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});