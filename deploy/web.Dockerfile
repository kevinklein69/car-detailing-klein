# Statische Website + Weiterleitung /api an den Anfrageformular-Dienst.
# Kopiert bewusst nur die öffentlichen Dateien – keinen Server-Code, nichts aus .claude/ oder .idea/.
FROM caddy:2-alpine

COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY index.html impressum.html datenschutz.html leistungen.html ueber-uns.html kontakt.html style.css script.js robots.txt sitemap.xml /srv/
COPY assets /srv/assets
