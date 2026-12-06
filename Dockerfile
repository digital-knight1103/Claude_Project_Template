# syntax=docker/dockerfile:1
# Obraz produkcyjny: backend + zbudowany frontend w jednym kontenerze (jeden origin = bez CORS).
# Budowanie: wieloetapowe. Obraz końcowy: bez npm/pnpm, bez kodu źródłowego, użytkownik bez roota.
# Dependabot aktualizuje obraz bazowy co tydzień (.github/dependabot.yml).

ARG NODE_IMAGE=node:26-trixie-slim

# ---------- build ----------
FROM ${NODE_IMAGE} AS build
WORKDIR /repo
ENV CI=true HUSKY=0
RUN npm install --global --ignore-scripts pnpm@12.26.0

# Najpierw tylko manifesty — warstwa z zależnościami cache'uje się między buildami.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm --filter @app/frontend build \
 && pnpm --filter @app/backend build \
 && pnpm --filter @app/backend deploy --prod /out

# ---------- runtime ----------
FROM ${NODE_IMAGE} AS runtime

# Łatki bezpieczeństwa systemu (np. OpenSSL) wychodzą częściej niż nowe wersje obrazu node —
# bez tego skan obrazu (Grype w CI) blokuje build do czasu wydania nowego obrazu bazowego.
RUN apt-get update \
 && apt-get upgrade --yes --no-install-recommends \
 && rm -rf /var/lib/apt/lists/*

# Menedżery pakietów nie są potrzebne w produkcji — to tylko dodatkowa powierzchnia ataku.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    STATIC_DIR=/app/public \
    MIGRATIONS_DIR=/app/drizzle

WORKDIR /app
# Pliki należą do roota, a aplikacja działa jako `node` — kod jest dla niej tylko do odczytu.
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/package.json ./package.json
COPY --from=build /repo/apps/backend/dist ./dist
COPY --from=build /repo/apps/backend/drizzle ./drizzle
COPY --from=build /repo/apps/frontend/dist ./public

USER node
EXPOSE 8080
CMD ["node", "--enable-source-maps", "dist/server.js"]
