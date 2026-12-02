FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
# Windows-generated lockfile lacks Linux Sharp binaries; use matching pinned versions.
RUN npm ci --include=optional && \
    case "$(node -p process.arch)" in x64|arm64) arch="$(node -p process.arch)" ;; *) exit 1 ;; esac && \
    npm install --no-save --package-lock=false --include=optional "@img/sharp-linux-${arch}@0.34.5" "@img/sharp-libvips-linux-${arch}@1.2.4" && \
    node -e "require('sharp')"
COPY . .
RUN npm test
ENV NODE_ENV=production
USER node
CMD ["npm", "start"]
