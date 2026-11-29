# Anfrageformular-Dienst. Node führt die TypeScript-Dateien direkt aus (kein Build-Schritt).
FROM node:26-alpine

ENV NODE_ENV=production \
    TZ=Europe/Berlin \
    PORT=3000

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src

# Nicht als root laufen
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "src/index.ts"]
