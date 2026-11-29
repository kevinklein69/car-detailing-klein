import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, MIN_FILL_MS } from '../src/validate.ts';

const now = 1_800_000_000_000;
const valid = {
  name: 'Max Muster',
  contact: 'max@example.de',
  vehicle: 'VW Golf 7',
  service: 'Premium-Paket',
  message: 'Mein Auto bräuchte mal wieder eine gründliche Aufbereitung.',
  website: '',
  started: String(now - 10_000),
};

test('gültige Anfrage mit E-Mail wird angenommen', () => {
  const r = validate(valid, now);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.inquiry.contactIsEmail, true);
    assert.equal(r.inquiry.vehicle, 'VW Golf 7');
  }
});

test('Telefonnummer statt E-Mail ist erlaubt', () => {
  const r = validate({ ...valid, contact: '0151 20069255' }, now);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.inquiry.contactIsEmail, false);
});

test('Fahrzeug ist optional', () => {
  const r = validate({ ...valid, vehicle: undefined }, now);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.inquiry.vehicle, '');
});

test('ausgefülltes Honeypot-Feld gilt als Spam', () => {
  const r = validate({ ...valid, website: 'https://spam.example' }, now);
  assert.deepEqual(r, { ok: false, spam: true });
});

test('zu schnelles Absenden gilt als Spam', () => {
  const r = validate({ ...valid, started: String(now - (MIN_FILL_MS - 1)) }, now);
  assert.deepEqual(r, { ok: false, spam: true });
});

test('fehlender Zeitstempel gilt als Spam', () => {
  const r = validate({ ...valid, started: undefined }, now);
  assert.deepEqual(r, { ok: false, spam: true });
});

test('fehlende Pflichtangaben liefern Fehlermeldungen je Feld', () => {
  const r = validate({ ...valid, name: ' ', contact: 'abc', service: 'Irgendwas', message: 'kurz' }, now);
  assert.equal(r.ok, false);
  if (!r.ok && !r.spam) {
    assert.deepEqual(Object.keys(r.errors).sort(), ['contact', 'message', 'name', 'service']);
  }
});

test('Steuerzeichen werden entfernt, Länge begrenzt', () => {
  const r = validate({ ...valid, name: 'Max\u0000 Muster\u0007', message: 'x'.repeat(5000) }, now);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.inquiry.name, 'Max Muster');
    assert.equal(r.inquiry.message.length, 4000);
  }
});
