export interface AuditActor {
  id: number;
  nom: string;
  prenom?: string | null;
  email?: string | null;
}

export interface AuditEntry {
  id: number;
  actor_id: number | null;
  action: string;
  subject_type: string | null;
  subject_id: number | null;
  description: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  updated_at: string;
  actor?: AuditActor | null;
}

export function actorName(actor?: AuditActor | null, fallback = "Utilisateur supprimé"): string {
  if (!actor) return fallback;
  return `${actor.prenom ?? ""} ${actor.nom}`.trim() || actor.email || fallback;
}

export function formatAuditDate(value: string, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function auditActionLabel(action: string): string {
  return action.replace(/[._-]+/g, " ").trim();
}
