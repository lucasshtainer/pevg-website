# Used by Render. Settings such as ADMIN_PASSWORD are read when the site starts,
# so no secret is ever stored in the image.
FROM node:22-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build && npm prune --omit=dev && chown -R node:node .next

ENV NODE_ENV=production
USER node
EXPOSE 3000
# Updates the database tables, then starts the site on the PORT that Render sets.
CMD ["npm", "run", "start:hosted"]
