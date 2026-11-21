import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useLanguage } from '@/i18n';

export default function BoutonVerifierRecu() {
  const { t } = useLanguage();
  return (
    <Link href="/verifier-recu" asChild>
      <Pressable>
        <Text style={{ color: '#1D4ED8', fontWeight: '600', marginTop: 4 }}>{t('Vérifier un reçu')} ›</Text>
      </Pressable>
    </Link>
  );
}
