import NetInfo from '@react-native-community/netinfo';

export async function verifierConnexion(): Promise<boolean> {
  const etat = await NetInfo.fetch();

  return etat.isConnected === true &&
    etat.isInternetReachable !== false;
}

export function surveillerConnexion(
  callback: (connecte: boolean) => void
) {
  return NetInfo.addEventListener((etat) => {
    const connecte =
      etat.isConnected === true &&
      etat.isInternetReachable !== false;

    callback(connecte);
  });
}
