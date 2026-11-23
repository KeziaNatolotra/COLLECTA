import {
  enregistrerValeurLocale,
  lireValeurLocale,
} from '@/offline/storage';

const CLE_PREFIXE = '@COLLECTA/fiche:';
const CLE_LISTE = '@COLLECTA/fiches_synchronisees';

export interface FicheResume {
  code: string;
  contribuable: {
    id: number;
    nom: string;
    prenom: string | null;
    reference: string;
    activite: string | null;
  };
}

export async function sauvegarderFiche<T>(
  code: string,
  fiche: T
): Promise<void> {
  await enregistrerValeurLocale(
    `${CLE_PREFIXE}${code}`,
    JSON.stringify(fiche)
  );

  const donnee = fiche as {
    valide?: boolean;
    contribuable?: FicheResume['contribuable'];
  };

  if (donnee.valide && donnee.contribuable) {
    const contenu = await lireValeurLocale(CLE_LISTE);
    let liste: FicheResume[] = [];

    try {
      liste = contenu ? JSON.parse(contenu) : [];
    } catch {
      liste = [];
    }

    const nouvelleFiche: FicheResume = {
      code,
      contribuable: donnee.contribuable,
    };

    const restantes = liste.filter((f) => f.code !== code);

    await enregistrerValeurLocale(
      CLE_LISTE,
      JSON.stringify([nouvelleFiche, ...restantes])
    );
  }
}

export async function lireFiche<T>(
  code: string
): Promise<T | null> {
  const contenu = await lireValeurLocale(`${CLE_PREFIXE}${code}`);

  if (!contenu) return null;

  try {
    return JSON.parse(contenu) as T;
  } catch {
    return null;
  }
}

export async function lireFichesSynchronisees(): Promise<FicheResume[]> {
  const contenu = await lireValeurLocale(CLE_LISTE);

  if (!contenu) return [];

  try {
    return JSON.parse(contenu) as FicheResume[];
  } catch {
    return [];
  }
}