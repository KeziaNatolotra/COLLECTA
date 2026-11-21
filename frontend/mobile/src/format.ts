export const RESULTAT: Record<string, string> = {
  conforme: 'Conforme',
  paiement_a_effectuer: 'Paiement à effectuer',
  retard: 'En retard',
  non_identifie: 'Non identifié',
  anomalie: 'Anomalie',
};

// Laravel renvoie des microsecondes : on les retire pour que la date soit lue partout.
export const lireDate = (s: string) => new Date(s.slice(0, 19) + 'Z');
