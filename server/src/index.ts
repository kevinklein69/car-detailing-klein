// Anfrageformular-Dienst für Car Detailing Klein
//
//   POST /api/anfrage   Anfrage annehmen (JSON oder klassisches Formular) und per E-Mail weiterleiten
//   GET  /api/health    Lebenszeichen für Docker
//
// Läuft hinter Caddy. Speichert nichts: Die Anfrage geht nur als E-Mail an MAIL_TO.

import http from 'node:http';
import nodemailer from 'nodemailer';
import { validate, type Inquiry } from './validate.ts';

const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT ?? 3000);
/** z. B. smtp://CarDetailingKlein%40outlook.com:PASSWORT@smtp-mail.outlook.com:587 – leer = Mails nur ins Log (lokal) */
const smtpUrl = process.env.SMTP_URL ?? '';
const mailFrom = process.env.MAIL_FROM ?? 'CarDetailingKlein@outlook.com';
const mailTo = process.env.MAIL_TO ?? 'CarDetailingKlein@outlook.com';
/** Hinter Caddy: echte Client-IP aus X-Forwarded-For übernehmen */
const trustProxy = process.env.TRUST_PROXY === '1';

if (production && !smtpUrl) throw new Error('SMTP_URL fehlt – ohne können keine Anfragen zugestellt werden');

const transport = smtpUrl
  ? nodemailer.createTransport(smtpUrl)
  : nodemailer.createTransport({ jsonTransport: true }); // lokal: Mail wird nur ausgegeben

// ---------- Schutz vor zu vielen Anfragen: höchstens 5 je Stunde und IP (nur im Speicher) ----------
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(ip);
}, 10 * 60 * 1000).unref();

// ---------- Hilfsfunktionen ----------
function clientIp(req: http.IncomingMessage): string {
  const forwarded = trustProxy ? String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() : '';
  return forwarded || req.socket.remoteAddress || 'unbekannt';
}

function readBody(req: http.IncomingMessage, limit = 20_000): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parse(raw: string, type: string): Record<string, unknown> {
  if (type.includes('application/json')) return JSON.parse(raw || '{}');
  return Object.fromEntries(new URLSearchParams(raw));
}

function send(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

/** Ohne JavaScript (klassisches Formular): zurück zur Seite mit Ergebnis im Anker */
function redirect(res: http.ServerResponse, result: 'gesendet' | 'fehler') {
  res.writeHead(303, { Location: `/?anfrage=${result}#kontakt` });
  res.end();
}

async function deliver(inquiry: Inquiry) {
  const lines = [
    'Neue Anfrage über das Formular auf der Website von Car Detailing Klein',
    '',
    `Name:      ${inquiry.name}`,
    `Kontakt:   ${inquiry.contact}`,
    `Fahrzeug:  ${inquiry.vehicle || '–'}`,
    `Leistung:  ${inquiry.service}`,
    '',
    'Nachricht:',
    inquiry.message,
  ];
  await transport.sendMail({
    from: { name: 'Website Car Detailing Klein', address: mailFrom },
    to: mailTo,
    replyTo: inquiry.contactIsEmail ? { name: inquiry.name, address: inquiry.contact } : undefined,
    subject: `Anfrage: ${inquiry.service} – ${inquiry.name}`,
    text: lines.join('\n'),
  });
}

// ---------- Server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { ok: true });
  if (url.pathname !== '/api/anfrage') return send(res, 404, { ok: false });
  if (req.method !== 'POST') return send(res, 405, { ok: false });

  const type = String(req.headers['content-type'] ?? '');
  const wantsJson = type.includes('application/json');

  let body: Record<string, unknown>;
  try {
    body = parse(await readBody(req), type);
  } catch {
    return wantsJson ? send(res, 400, { ok: false, error: 'Ungültige Anfrage.' }) : redirect(res, 'fehler');
  }

  if (rateLimited(clientIp(req))) {
    return wantsJson
      ? send(res, 429, { ok: false, error: 'Zu viele Anfragen. Bitte versuch es später erneut.' })
      : redirect(res, 'fehler');
  }

  const result = validate(body);
  if (!result.ok && result.spam) {
    // Bots bekommen eine Erfolgsmeldung, damit sie nicht weiterprobieren – es wird aber nichts verschickt
    return wantsJson ? send(res, 200, { ok: true }) : redirect(res, 'gesendet');
  }
  if (!result.ok) {
    return wantsJson ? send(res, 422, { ok: false, errors: result.errors }) : redirect(res, 'fehler');
  }

  try {
    await deliver(result.inquiry);
    if (!smtpUrl) console.log('[lokal] Anfrage erhalten:', result.inquiry);
    return wantsJson ? send(res, 200, { ok: true }) : redirect(res, 'gesendet');
  } catch (err) {
    console.error('Versand fehlgeschlagen:', err);
    return wantsJson
      ? send(res, 502, { ok: false, error: 'Die Anfrage konnte gerade nicht gesendet werden.' })
      : redirect(res, 'fehler');
  }
});

server.listen(port, () => console.log(`Anfrageformular läuft auf Port ${port}${smtpUrl ? '' : ' (lokal, ohne Mailversand)'}`));
