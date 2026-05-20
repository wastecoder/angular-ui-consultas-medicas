# --- Stage 1: build da SPA Angular ---
FROM node:22-alpine AS build
WORKDIR /app

# Instala dependencias primeiro para aproveitar o cache de camadas do Docker.
COPY package*.json ./
RUN npm ci

# Copia o restante do codigo e gera o build de producao.
COPY . .
RUN npm run build

# --- Stage 2: serve os arquivos estaticos com Nginx ---
FROM nginx:1.27-alpine

# Config com fallback de SPA (try_files -> /index.html).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia apenas o resultado do build (pasta browser/) da stage anterior.
COPY --from=build /app/dist/angular-consultas-medicas/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
