import { Image, View } from 'react-native';

export default function LogoCollecta({ taille = 44 }: { taille?: number }) {
  const k = taille / 262;
  return (
    <View
      style={{
        width: taille,
        height: taille,
        borderRadius: taille * 0.2,
        overflow: 'hidden',
        marginBottom: 6,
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
  );
}
