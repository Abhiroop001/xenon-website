# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Upgrade npm to match local version that generated the lockfile
RUN npm install -g npm@11

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# Stage 2: Production
FROM node:20-alpine

WORKDIR /app

# Upgrade npm to match local version that generated the lockfile
RUN npm install -g npm@11

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy compiled source
COPY --from=builder /app/dist ./dist

EXPOSE 8080

# Start the application
CMD ["node", "dist/server.js"]
