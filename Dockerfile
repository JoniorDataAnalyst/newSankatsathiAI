FROM node:22-alpine

WORKDIR /app

# Install dependencies (including Vite for building the frontend)
COPY package*.json ./
RUN npm ci

# Copy application source and build the production frontend bundle
COPY . .
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

USER node

CMD ["node", "server/index.js"]
