import { Image, Text, View } from 'react-native';

export default function LogoCollecta({
  taille = 44,
  avecNom = false,
}: {
  taille?: number;
  avecNom?: boolean;
}) {
  const k = taille / 262;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
      <View
        style={{
          width: taille,
          height: taille,
          borderRadius: taille * 0.2,
          overflow: 'hidden',
        }}
      >
        <Image
          source={require('../../assets/images/collecta-photo.jpg')}
          style={{
            position: 'absolute',
            width: 1036 * k,
            height: 896 * k,
            left: -168 * k,
            top: -286 * k,
          }}
        />
      </View>
      {avecNom && (
        <Text style={{ fontSize: 22, fontWeight: '800', color: '#1D4ED8', letterSpacing: 1.5 }}>
          COLLECTA
        </Text>
      )}
    </View>
  );
}
