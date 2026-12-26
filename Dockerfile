# Used by Render. Settings such as ADMIN_PASSWORD are read when the site starts,
# so no secret is ever stored in the image.
FROM node:22-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build && npm prune --omit=dev && chown -R node:node .next
# An empty database, made here because it needs more memory than a small server has.
RUN node --import tsx scripts/disk-db.ts template && chown -R node:node db-template

ENV NODE_ENV=production
# Keeps Linux from holding on to memory the site has finished with.
ENV MALLOC_ARENA_MAX=2
EXPOSE 3000
# Checks the storage, then starts the site on the PORT that Render sets.
CMD ["sh", "scripts/start-container.sh"]
