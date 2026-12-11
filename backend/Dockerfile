FROM node:22-alpine AS shared-build
WORKDIR /workspace/shared
COPY shared/package*.json ./
RUN npm ci
COPY shared/tsconfig.json ./
COPY shared/src ./src
RUN npm run build

FROM node:22-alpine AS build
WORKDIR /workspace/backend

COPY backend/package*.json ./
COPY --from=shared-build /workspace/shared /workspace/shared
RUN npm ci

COPY backend/tsconfig.json ./
COPY backend/prisma ./prisma
COPY backend/src ./src
RUN npx prisma generate && npm run build

FROM build AS migration
CMD ["npx", "prisma", "migrate", "deploy"]

FROM build AS production-deps
RUN npm prune --omit=dev

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app


COPY backend/package*.json ./
COPY --from=shared-build /workspace/shared /workspace/shared
COPY --from=production-deps /workspace/backend/node_modules ./node_modules
COPY --from=build /workspace/backend/prisma ./prisma
COPY --from=build /workspace/backend/dist ./dist

USER node
EXPOSE 4000

CMD ["node", "dist/server.js"]
