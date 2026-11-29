# Website und Anfrageformular auf dem Server

Gedacht für denselben Server wie Stempfy und Klein Digitalisierung: Der **Caddy aus dem Stempfy-Projekt** hält die
Ports 80/443 und holt die Zertifikate; dieses Projekt läuft daneben, ohne eigene Ports nach außen.

```
Internet ──443──▶ Caddy (Stempfy) ──▶ cdk-web (Caddy :80) ──┬── /api/* ──▶ cdk-anfrage (Node :3000) ──▶ SMTP ──▶ CarDetailingKlein@outlook.com
                                                            └── Website (statische Dateien)
```

Das Formular speichert nichts: Jede Anfrage geht nur als E-Mail an `MAIL_TO`. Spamschutz: unsichtbares Feld für Bots,
Mindest-Ausfüllzeit von 3 Sekunden und höchstens 5 Anfragen je Stunde und IP.

Ohne laufenden Formular-Dienst (z. B. bei reinem Static-Hosting) zeigt die Seite beim Absenden eine Fehlermeldung
mit Links zu WhatsApp und E-Mail – es geht also keine Anfrage still verloren.

## Einrichtung

1. **DNS:** Die Domain zeigt per A-Eintrag auf den Server.

2. **Repository auf den Server holen und Zugangsdaten eintragen:**

   ```bash
   git clone https://github.com/kevinklein69/car-detailing-klein.git && cd car-detailing-klein/deploy
   cp .env.example .env
   nano .env   # SMTP_URL mit dem Postfach-Passwort
   docker network ls | grep stempfy   # Netzwerkname prüfen, ggf. STEMPFY_NETWORK anpassen
   docker compose up -d --build
   ```

3. **Im Stempfy-Projekt** die Domain an `cdk-web` weiterreichen – in `deploy/Caddyfile` ergänzen
   (Domain anpassen):

   ```
   deine-domain.de {
   	encode zstd gzip
   	reverse_proxy cdk-web:80
   }
   ```

   Danach im Stempfy-Ordner: `docker compose -f docker-compose.prod.yml up -d --build web`

4. **Testen:** Website aufrufen, Formular absenden – die Mail kommt an `MAIL_TO`.
   Bei Problemen: `docker compose logs anfrage`.

## Aktualisieren

```bash
cd car-detailing-klein && git pull && cd deploy && docker compose up -d --build
```

## Lokal entwickeln

```bash
npm --prefix server install
npm --prefix server run dev        # Formular-Dienst auf Port 3000, ohne SMTP_URL nur Ausgabe im Terminal
node .claude/serve.js              # Website auf Port 8123, leitet /api an Port 3000 weiter
npm --prefix server test           # Prüfung der Formular-Eingaben
```
