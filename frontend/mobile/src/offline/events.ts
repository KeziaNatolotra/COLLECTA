type Ecouteur = () => void;

const ecouteurs = new Set<Ecouteur>();

export function ecouterSynchro(ecouteur: Ecouteur): () => void {
  ecouteurs.add(ecouteur);
  return () => {
    ecouteurs.delete(ecouteur);
  };
}

export function signalerSynchro(): void {
  ecouteurs.forEach((ecouteur) => ecouteur());
}
