# syntax=docker/dockerfile:1

# Debian slim instead of Alpine: onnxruntime-node (text embedding) ships glibc binaries only.
FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS builder
WORKDIR /app
# The CPU runtime comes with the package; no CUDA download.
ENV ONNXRUNTIME_NODE_INSTALL=skip

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/fmt-core/package.json packages/fmt-core/tsconfig.json ./packages/fmt-core/
COPY apps/server/package.json apps/server/tsconfig.json ./apps/server/
COPY apps/web/package.json apps/web/tsconfig.json ./apps/web/

RUN npm ci

COPY data ./data
COPY packages/fmt-core ./packages/fmt-core
COPY apps/web ./apps/web
COPY apps/server ./apps/server

RUN npm run build
RUN npm prune --omit=dev && mkdir -p /app/models \
  && rm -rf node_modules/onnxruntime-node/bin/napi-v*/darwin node_modules/onnxruntime-node/bin/napi-v*/win32 \
  && find node_modules/onnxruntime-node/bin -name 'libonnxruntime_providers_*' ! -name '*shared*' -delete

FROM node:22-bookworm-slim AS runtime
LABEL org.opencontainers.image.source="https://github.com/janschachtschabel/Facettierte-Methodentaxonomie" \
      org.opencontainers.image.description="FMT Methodendatenbank – Web-App, REST API, Linked Data & MCP-Server (CC BY 4.0 / Apache-2.0)" \
      org.opencontainers.image.licenses="Apache-2.0"
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
# The text model (Mozilla moz-embeddings-de-en, q8, about 32 MB) is not part of the image: the server downloads it in the background at the first
# start into the volume /app/models and keeps answering meanwhile (FMT_EMBEDDING_DOWNLOAD=0 or FMT_EMBEDDING_MODEL=none turn it off).
ENV FMT_EMBEDDING_DOWNLOAD=1
# Stundenleser (GeistBERT, ONNX fp16, ca. 0,25 GB, MIT; Fassung 2 mit 85 Merkmalen): liest Stundenmerkmale für die Kettenwahl ohne LLM. Wird wie das Textmodell beim
# ersten Start im Hintergrund ins Volume /app/models geladen; FMT_STUNDENLESER_REPO= (leer) oder FMT_STUNDENLESER_DIR=none
# schalten ihn ab.
ENV FMT_STUNDENLESER_REPO=JanSchachtschabel/fmt-stundenleser-geistbert-base
ENV FMT_STUNDENLESER_REVISION=948c6f6a7363fdb97aec8defd2d86b29039fb760
ENV FMT_STUNDENLESER_DTYPE=fp16
# Phasentext-Modell (mT5-small, ONNX fp32, ca. 395 MB, MIT): schreibt im letzten Baukastenschritt den Ablauf jeder Phase ohne LLM.
# Wird wie der Stundenleser beim ersten Start ins Volume geladen; FMT_PHASENTEXT_REPO= (leer) oder FMT_PHASENTEXT_DIR=none schalten es ab.
ENV FMT_PHASENTEXT_REPO=JanSchachtschabel/fmt-phasentext-mt5-small-de
ENV FMT_PHASENTEXT_REVISION=56f4626d6dce92e68c3dc98f58448f17a908d0f4
ENV HOST=0.0.0.0

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/fmt-core/package.json ./packages/fmt-core/
COPY --from=builder /app/packages/fmt-core/dist ./packages/fmt-core/dist
COPY --from=builder /app/apps/server/package.json ./apps/server/
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/web/dist ./apps/web/dist
COPY --from=builder /app/dist-data ./dist-data
COPY scripts/download-m2v.mjs scripts/download-textmodell.mjs ./scripts/
COPY --from=builder --chown=node:node /app/models ./models

USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/server/dist/index.js"]
