# Web image: static React build served by unprivileged nginx (T21). Podman and the CI Docker engine read this file.
#   podman build -t marketplace/marketplace-web:dev frontend
# In production the BFF (or ingress) routes /api, /bff, /oauth2, /login, /logout; this image serves only files.
# Bases pinned by digest; update tag and digest together.
ARG NODE_IMAGE=docker.io/library/node:24-alpine@sha256:d8d97e479cdc64f052f81f129362168717c59783ade8dcc1abd22e1cca8dbd7c
ARG NGINX_IMAGE=docker.io/nginxinc/nginx-unprivileged:1.31.7-alpine3.24@sha256:c3bcf3d1a53a027bfa515b9fe4fbbe7bf6b791476a5af853de439ad494b145bd

# ---- Stage 1: build ----
FROM ${NODE_IMAGE} AS build
WORKDIR /web
# Lockfile first: the dependency layer is reused until package-lock.json changes.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- Stage 2: runtime (nginx as user 101 on port 8080; no root, no build tools) ----
FROM ${NGINX_IMAGE}
# The pinned base is weeks old; Alpine publishes fixed packages faster than new image tags appear
# (T21 scan: 20 fixable HIGH CVEs in curl, libxml2, libexpat, musl, zlib). Upgrade at build time, then drop root.
USER root
RUN apk upgrade --no-cache
USER 101
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /web/dist /usr/share/nginx/html
EXPOSE 8080
