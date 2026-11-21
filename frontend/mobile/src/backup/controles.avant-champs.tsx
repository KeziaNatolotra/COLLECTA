import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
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

export default function ControlesScreen() {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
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

  const resultats: {
    valeur: 'conforme' | 'paiement_a_effectuer' | 'retard' | 'non_identifie' | 'anomalie';
    libelle: string;
  }[] = [
    { valeur: 'conforme', libelle: 'Conforme' },
    { valeur: 'paiement_a_effectuer', libelle: 'Paiement à effectuer' },
    { valeur: 'retard', libelle: 'En retard' },
    { valeur: 'non_identifie', libelle: 'Non identifié' },
    { valeur: 'anomalie', libelle: 'Anomalie' },
  ];

  const enregistrer = async () => {
    const codeQR = Array.isArray(code) ? code[0] : code;

    if (!codeQR || !codeQR.trim()) {
      Alert.alert(
        'Code QR manquant',
        'Retournez à la fiche du contribuable et rescanez son QR code.'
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
        'Succès',
        'Le contrôle a été enregistré sur le serveur.',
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
            'Contrôle enregistré localement',
            'Le contrôle est conservé sur ce téléphone et sera synchronisé lorsque la connexion sera rétablie.',
            [{ text: 'OK', onPress: () => router.back() }]
          );
        } catch {
          Alert.alert(
            'Erreur',
            'Impossible de sauvegarder le contrôle sur le téléphone. Ne quittez pas cet écran avant d’avoir réessayé.'
          );
        }
      } else {
        Alert.alert(
          'Erreur',
          e instanceof Error ? e.message : 'Impossible d’enregistrer le contrôle.'
        );
      }
    } finally {
      setEnCours(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Enregistrer un contrôle</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Contribuable</Text>
        <Text style={styles.name}>{nom || 'Aucun nom'}</Text>
        <Text style={styles.muted}>Référence : {reference || '-'}</Text>
        <Text style={styles.muted}>ID : {contribuableId || '-'}</Text>
      </View>

      <Text style={styles.label}>Résultat du contrôle</Text>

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

      <Text style={styles.label}>Observation (facultative)</Text>
      <TextInput
        style={styles.input}
        value={observation}
        onChangeText={setObservation}
        placeholder="Ajouter une observation..."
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
  {enCours ? 'Enregistrement...' : 'Enregistrer le contrôle'}
</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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