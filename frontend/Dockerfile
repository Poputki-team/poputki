FROM node:22-alpine AS shared-build
WORKDIR /workspace/shared
COPY shared/package*.json ./
RUN npm ci
COPY shared/tsconfig.json ./
COPY shared/src ./src
RUN npm run build

FROM node:22-alpine AS build
WORKDIR /workspace/frontend

COPY frontend/package*.json ./
COPY --from=shared-build /workspace/shared /workspace/shared
RUN npm ci

COPY frontend/tsconfig*.json ./
COPY frontend/vite.config.ts frontend/index.html ./
COPY frontend/public ./public
COPY frontend/src ./src
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/frontend/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
