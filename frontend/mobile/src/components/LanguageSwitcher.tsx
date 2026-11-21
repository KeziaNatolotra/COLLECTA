import { Languages } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { useLanguage, type AppLanguage } from '@/i18n';

export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();

  const chooseLanguage = (nextLanguage: AppLanguage) => {
    setLanguage(nextLanguage);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Choisir la langue')}
      style={styles.button}
      onPress={() => Alert.alert(t('Choisir la langue'), undefined, [
        { text: t('Malgache'), onPress: () => chooseLanguage('mg') },
        { text: t('Français'), onPress: () => chooseLanguage('fr') },
        { text: t('Masquer'), style: 'cancel' },
      ])}
    >
      <Languages size={17} color="#1D4ED8" />
      <Text style={styles.label}>{language.toUpperCase()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  label: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '700',
  },
});
