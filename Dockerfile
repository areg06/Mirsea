FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=registry_ca \
    if [ -f /run/secrets/registry_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/registry_ca; fi; \
    npm ci --omit=dev --include=optional --ignore-scripts --no-audit --no-fund \
    && node --input-type=module -e "import sharp from 'sharp'; await sharp({ create: { width: 1, height: 1, channels: 3, background: 'white' } }).png().toBuffer()"

FROM node:24-bookworm-slim
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4173 \
    MIRSEA_DATA_DIR=/data
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node storefront/*.mjs ./storefront/
COPY --chown=node:node storefront/public ./storefront/public
COPY --chown=node:node storefront/pages/admin-preview-copy.js ./storefront/pages/admin-preview-copy.js
RUN install -d -o node -g node -m 0700 /data
USER node:node
VOLUME ["/data"]
EXPOSE 4173
STOPSIGNAL SIGTERM
CMD ["node", "storefront/server.mjs"]
