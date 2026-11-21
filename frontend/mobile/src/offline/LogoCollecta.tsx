import { Image, View } from 'react-native';

export default function LogoCollecta({
  taille = 44,
  avecNom = false,
}: {
  taille?: number;
  avecNom?: boolean;
}) {
  const k = taille / 300;

  return (
    <View
      style={{
        width: taille * 2.45,
        height: taille,
        overflow: 'hidden',
        marginBottom: 6,
      }}
    >
      <Image
        source={require('../../assets/images/collecta-photo.jpg')}
        resizeMode="stretch"
        style={{
          position: 'absolute',
          width: 1036 * k,
          height: 896 * k,
          left: -145 * k,
          top: -270 * k,
        }}
      />
    </View>
  );
}
