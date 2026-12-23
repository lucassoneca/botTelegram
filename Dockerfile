# 1. Compila o painel
FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2. Imagem final: bot e painel
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY src ./src
COPY examples ./examples
COPY --from=frontend /frontend/dist ./frontend/dist
RUN mkdir data && chown node data
USER node
EXPOSE 8086
CMD ["node", "src/index.js"]
