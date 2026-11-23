import { api } from '@/api';
import { sauvegarderFiche } from '@/offline/fiches';
import {
  enregistrerValeurLocale,
  lireValeurLocale,
} from '@/offline/storage';

const CLE = '@COLLECTA/donnees_hors_ligne';

export interface DonneesHorsLigne {
  zones: { id: number; nom: string | null }[];
  contribuables: {
    code: string | null;
    fiche: {
      valide: boolean;
      contribuable: {
        id: number;
        nom: string;
        prenom: string | null;
        reference: string;
        zone_id: number | null;
        raison_sociale?: string | null;
        activite?: string | null;
        type?: string | null;
      };
      obligations: {
        id: number;
        libelle: string | null;
        montant_du: number | string;
        montant_paye: number | string;
        montant_exonere: number | string;
        penalite: number | string;
        reste_a_payer: number | string;
        statut: string;
        date_echeance: string | null;
        penalite_type: string | null;
        penalite_valeur: number | string | null;
      }[];
      taxes: {
        id: number;
        libelle: string | null;
        montant_du: number | string;
        montant_paye: number | string;
        montant_exonere: number | string;
        penalite: number | string;
        reste_a_payer: number | string;
        statut: string;
        date_echeance: string | null;
        penalite_type: string | null;
        penalite_valeur: number | string | null;
      }[];
    };
  }[];
  taxes: {
    id: number;
    libelle: string;
    montant_fixe: number | string | null;
    periodicite: string | null;
    periodicite_id: number;
    delai_paiement_jours: number;
    penalite_type: string;
    penalite_valeur: number | string;
  }[];
  controles: {
    id: number;
    client_operation_id: string;
    agent_id: number;
    contribuable_id: number;
    statut: string;
    observation: string | null;
    latitude: number | string | null;
    longitude: number | string | null;
    effectue_at: string;
    contribuable: {
      id: number;
      nom: string;
      prenom: string | null;
      contribuable?: {
        reference: string | null;
        zone_id: number | null;
      } | null;
    } | null;
  }[];
  paiements: {
    id: number;
    obligation_id: number;
    initiateur_id: number;
    montant: number | string;
    moyen: string;
    statut: string;
    motif_refus: string | null;
    virement_reference: string | null;
    virement_effectue_at: string | null;
    created_at: string;
    obligation?: {
      contribuable_id: number;
      taxe_id: number;
      date_echeance: string | null;
      periode_debut: string;
      periode_fin: string;
      contribuable?: {
        id: number;
        nom: string;
        prenom: string | null;
        contribuable?: {
          reference: string | null;
          zone_id: number | null;
        } | null;
      } | null;
      taxe?: { libelle: string | null } | null;
    } | null;
  }[];
  synchronise_at: string;
}

export async function telechargerDonneesHorsLigne(): Promise<number> {
  const d = await api<DonneesHorsLigne>('/api/mobile/donnees-hors-ligne');
  for (const c of d.contribuables) {
    if (c.code) await sauvegarderFiche(c.code, c.fiche);
  }
  await enregistrerValeurLocale(CLE, JSON.stringify(d));
  return d.contribuables.length;
}

export async function lireDonneesHorsLigne(): Promise<DonneesHorsLigne | null> {
  const t = await lireValeurLocale(CLE);
  if (!t) return null;
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
}
