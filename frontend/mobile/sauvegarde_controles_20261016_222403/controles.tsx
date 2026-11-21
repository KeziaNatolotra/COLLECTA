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
  const { contribuableId, nom, reference } = useLocalSearchParams<{
    contribuableId: string;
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
    const idRecu = Array.isArray(contribuableId)
      ? contribuableId[0]
      : contribuableId;

    if (!idRecu || !Number.isInteger(Number(idRecu))) {
      Alert.alert('Erreur', 'Aucun contribuable valide sélectionné.');
      return;
    }

    setEnCours(true);

    const donnees = {
      contribuable_id: Number(idRecu),
      resultat,
      observation: observation.trim() || null,
      effectue_at: new Date().toISOString(),
    };

    try {
      await api('/api/controles', {
        method: 'POST',
        body: {
          contribuable_id: donnees.contribuable_id,
          resultat: donnees.resultat,
          observation: donnees.observation,
        },
      });

      Alert.alert(
        'Succès',
        'Le contrôle a été enregistré sur le serveur.',
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) {
        try {
          await ajouterOperation({
            id: `controle-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: 'controle',
            donnees,
            statut: 'en_attente',
            tentatives: 0,
          });

          Alert.alert(
            'Contrôle enregistré localement',
            'Le contrôle est conservé sur ce téléphone et sera en attente de synchronisation lorsque la connexion sera rétablie.',
            [{ text: 'OK', onPress: () => router.back() }],
          );
        } catch {
          Alert.alert(
            'Erreur',
            "Impossible de sauvegarder le contrôle sur le téléphone. Ne quittez pas cet écran avant d'avoir réessayé.",
          );
        }
      } else {
        Alert.alert(
          'Erreur',
          e instanceof Error ? e.message : "Impossible d'enregistrer le contrôle.",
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
    backgroundColor: '#E8F1EC',
    flexGrow: 1,
  },
  title: {
    color: '#17402D',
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
    color: '#17402D',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
  },
  muted: {
    color: '#6B7A72',
  },
  option: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD8CF',
    borderRadius: 8,
    padding: 14,
  },
  optionSelected: {
    borderColor: '#17402D',
    backgroundColor: '#D5E7DA',
  },
  optionText: {
    color: '#33443A',
    fontSize: 15,
  },
  optionTextSelected: {
    color: '#17402D',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD8CF',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#17402D',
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