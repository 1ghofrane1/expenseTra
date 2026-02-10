# ── Backend Dockerfile (multi-stage) ──

# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --production

# Stage 2: Production image
FROM node:20-alpine
WORKDIR /app

# Copy only production dependencies from Stage 1
COPY --from=deps /app/node_modules ./node_modules

# Copy application source code
COPY . .

# Expose the backend port
EXPOSE 3001

# Start the server
CMD ["node", "src/index.js"]
