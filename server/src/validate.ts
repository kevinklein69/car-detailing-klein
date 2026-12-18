// Prüft die Eingaben aus dem Anfrageformular. Bewusst ohne Abhängigkeiten, damit es leicht testbar ist.

export const SERVICES = [
  'Basis-Paket',
  'Premium-Paket',
  'Deluxe-Paket',
  'Innenaufbereitung',
  'Innenaufbereitung intensiv',
  'Qualitätshandwäsche',
  'Einstufige Politur',
  'Zweistufige Politur',
  // alte Bezeichnungen – für noch offene ältere Seitenversionen
  'Glanzpolitur',
  'Glanzpolitur einstufig',
  'Glanzpolitur zweistufig',
  'Keramikversiegelung',
  'Lederpflege',
  'Kratzerentfernung',
  'Angebot: Innen + Qualitätswäsche',
  'Noch unsicher – bitte beraten',
] as const;

export type Inquiry = {
  name: string;
  contact: string;
  vehicle: string;
  service: string;
  message: string;
  /** true, wenn „contact“ eine E-Mail-Adresse ist (dann wird sie als Antwort-Adresse gesetzt) */
  contactIsEmail: boolean;
};

export type ValidationResult =
  | { ok: true; inquiry: Inquiry }
  | { ok: false; spam: true }
  | { ok: false; spam: false; errors: Record<string, string> };

/** Mindestzeit zwischen Laden der Seite und Absenden – schneller sind fast nur Bots */
export const MIN_FILL_MS = 3000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()/\-]{6,25}$/;

function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // Steuerzeichen entfernen (außer Zeilenumbrüchen), Leerraum glätten
  return value.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim().slice(0, max);
}

export function validate(body: Record<string, unknown>, now = Date.now()): ValidationResult {
  // Honeypot: unsichtbares Feld, das nur Bots ausfüllen
  if (typeof body.website === 'string' && body.website.trim() !== '') return { ok: false, spam: true };

  // Zeitfalle: Zeitstempel beim Laden der Seite
  const started = Number(body.started);
  if (!Number.isFinite(started) || now - started < MIN_FILL_MS || now - started > 24 * 60 * 60 * 1000) {
    return { ok: false, spam: true };
  }

  const name = text(body.name, 100).replace(/\s+/g, ' ');
  const contact = text(body.contact, 120).replace(/\s+/g, ' ');
  const vehicle = text(body.vehicle, 100).replace(/\s+/g, ' ');
  const service = text(body.service, 60);
  const message = text(body.message, 4000);

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = 'Bitte gib deinen Namen an.';

  const contactIsEmail = EMAIL.test(contact);
  if (!contactIsEmail && !PHONE.test(contact)) {
    errors.contact = 'Bitte gib eine gültige Telefonnummer oder E-Mail-Adresse an.';
  }

  if (!(SERVICES as readonly string[]).includes(service)) errors.service = 'Bitte wähle eine Leistung aus.';
  if (message.length < 10) errors.message = 'Bitte beschreib dein Anliegen kurz (mindestens 10 Zeichen).';

  if (Object.keys(errors).length > 0) return { ok: false, spam: false, errors };
  return { ok: true, inquiry: { name, contact, vehicle, service, message, contactIsEmail } };
}
