import { CameraView, useCameraPermissions } from 'expo-camera';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '@/api';
import CarteRecu from '@/offline/CarteRecu';
import { useLanguage } from '@/i18n';

export default function VerifierRecuScreen() {
  const { t } = useLanguage();
  const [permission, demander] = useCameraPermissions();
  const [scanne, setScanne] = useState(false);
  const [charge, setCharge] = useState(false);
  const [data, setData] = useState<any>(null);
  const [erreur, setErreur] = useState('');
  const [saisie, setSaisie] = useState('');

  const verifier = async (valeur: string) => {
    if (scanne || !valeur.trim()) return;
    setScanne(true);
    setCharge(true);
    setErreur('');
    let numero = valeur.trim();
    try {
      const url = new URL(numero);
      const seg = url.pathname.split('/').filter(Boolean);
      if (seg.length) numero = decodeURIComponent(seg[seg.length - 1]);
    } catch {
      // Le QR contient déjà le numéro du reçu.
    }
    try {
      setData(await api<any>('/api/mobile/recus/verifier/' + encodeURIComponent(numero)));
    } catch (e: any) {
      setErreur(
        e?.status === 0
          ? t('Vérification impossible hors connexion : un reçu doit être contrôlé auprès du serveur.')
          : t('Vérification impossible.')
      );
    } finally {
      setCharge(false);
    }
  };

  const recommencer = () => {
    setData(null);
    setErreur('');
    setSaisie('');
    setScanne(false);
  };

  if (charge) {
    return (
      <View style={s.centre}>
        <ActivityIndicator color="#1D4ED8" />
      </View>
    );
  }

  if (data || erreur) {
    return (
      <ScrollView contentContainerStyle={s.contenu}>
        <Stack.Screen options={{ title: t('Vérifier un reçu') }} />
        {data && <CarteRecu data={data} />}
        {erreur !== '' && <Text style={s.erreur}>{erreur}</Text>}
        <Pressable style={s.bouton} onPress={recommencer}>
          <Text style={s.boutonTexte}>{t('Vérifier un autre reçu')}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <View style={s.page}>
      <Stack.Screen options={{ title: t('Vérifier un reçu') }} />
      {!permission ? (
        <Text style={s.info}>{t('Vérification de la caméra...')}</Text>
      ) : !permission.granted ? (
        <View style={s.contenu}>
          <Text style={s.info}>{t('L’accès à la caméra est nécessaire pour scanner le QR code d’un reçu.')}</Text>
          <Pressable style={s.bouton} onPress={demander}>
            <Text style={s.boutonTexte}>{t('Autoriser la caméra')}</Text>
          </Pressable>
        </View>
      ) : (
        <CameraView
          style={s.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanne ? undefined : ({ data: d }) => verifier(d)}
        />
      )}
      <View style={s.saisie}>
        <TextInput
          style={s.input}
          placeholder={t('Ou saisissez le numéro du reçu')}
          accessibilityLabel={t('Numéro du reçu')}
          autoCapitalize="characters"
          value={saisie}
          onChangeText={setSaisie}
        />
        <Pressable style={s.bouton} onPress={() => verifier(saisie)}>
          <Text style={s.boutonTexte}>{t('Vérifier')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EFF6FF' },
  camera: { flex: 1 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  contenu: { padding: 16, gap: 12, maxWidth: 480, width: '100%', alignSelf: 'center', backgroundColor: '#EFF6FF', flexGrow: 1 },
  info: { padding: 16, color: '#1E293B' },
  erreur: { color: '#c0392b', textAlign: 'center', marginTop: 16 },
  saisie: { padding: 12, gap: 8, backgroundColor: '#fff' },
  input: { borderWidth: 1.5, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, fontSize: 16 },
  bouton: { backgroundColor: '#1D4ED8', padding: 14, borderRadius: 10, alignItems: 'center' },
  boutonTexte: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
