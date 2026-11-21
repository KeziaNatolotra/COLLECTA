import { api } from '@/api';

export async function confirmerMobileMoney(paiement: any): Promise<boolean> {
  const ref = paiement?.transaction?.reference_externe;
  if (!ref) return false;
  await api('/api/mock-mobile-money/' + encodeURIComponent(ref) + '/simulate', {
    method: 'POST',
    body: { resultat: 'succes' },
  });
  return true;
}
