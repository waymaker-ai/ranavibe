# Build an installable preview from the same revision as the site. Keep tools
# and tests out of the web image and stop the release on any failed check.
FROM node:22-slim AS guard
WORKDIR /guard
COPY packages/guard/package.json ./
RUN npm install --no-audit --no-fund --ignore-scripts
COPY packages/guard/tsconfig.json packages/guard/README.md packages/guard/.npmignore LICENSE ./
COPY packages/guard/src ./src
COPY website/app/playground/detection.ts ./playground/
COPY website/app/playground/__tests__/playground.test.ts ./playground/__tests__/
RUN npm exec -- vitest run --globals --maxWorkers=2 --minWorkers=1 src playground/__tests__/playground.test.ts
RUN npm run build && mkdir /downloads && npm pack --ignore-scripts --pack-destination /downloads
WORKDIR /consumer
COPY website/app/docs/quick-start/example.mjs ./
COPY website/app/playground/tool-examples.mjs website/app/playground/verify-examples.mjs ./
RUN npm init -y >/dev/null && npm install --ignore-scripts --no-audit --no-fund /downloads/*.tgz && \
    node --input-type=module -e "import {example} from './example.mjs'; process.stdout.write(example)" > check.mjs && \
    node --input-type=module -e "import {channels} from './example.mjs'; process.stdout.write(channels)" > channels.mjs && \
    node check.mjs && node channels.mjs && node verify-examples.mjs && node -e "require('@waymakerai/aicofounder-guard').createGuard()" && \
    cd /downloads && sha256sum *.tgz > SHA256SUMS.txt

FROM node:22-slim AS build
WORKDIR /app
COPY website/package.json website/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY website/. .
COPY --from=guard /downloads/ ./public/downloads/
# Preserve the exact published bytes for clients pinned to the first preview.
RUN cd public/downloads && sha256sum -c waymakerai-aicofounder-guard-1.0.1-rc.1.tgz.sha256
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.js ./next.config.js

EXPOSE 3000
CMD ["npm", "start"]
