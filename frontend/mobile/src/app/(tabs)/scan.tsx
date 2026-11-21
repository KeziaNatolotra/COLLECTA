import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useCourant } from '@/courant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useLanguage } from '@/i18n';

export default function ScanScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const { setCode } = useCourant();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  const openFiche = (valeur: string) => {
    if (!valeur) return;
    let code = valeur.trim();
    try {
      const url = new URL(code);
      const segments = url.pathname.split('/').filter(Boolean);
      const dernier = segments[segments.length - 1];
      if (dernier) code = decodeURIComponent(dernier);
    } catch {
      // Le QR contient déjà un code simple.
    }
    setScanned(true);
    setCode(code);
    router.push({ pathname: '/fiche', params: { code } });
    setTimeout(() => setScanned(false), 1500);
  };

  return (
    <ThemedView style={styles.container}>
      {!permission ? (
        <ThemedText>{t('Vérification de la caméra...')}</ThemedText>
      ) : !permission.granted ? (
        <View style={styles.block}>
          <ThemedText>{t('L’accès à la caméra est nécessaire pour scanner un QR Code.')}</ThemedText>
          <Pressable style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>{t('Autoriser la caméra')}</Text>
          </Pressable>
        </View>
      ) : (
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanned ? undefined : ({ data }) => openFiche(data)}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 1 },
  block: { padding: 16, gap: 10 },
  button: { backgroundColor: '#1D4ED8', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
