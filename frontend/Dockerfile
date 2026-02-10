# ── Frontend Dockerfile (multi-stage) ──

# Stage 1: Build the React app
FROM node:20-alpine AS build
WORKDIR /app

# Copy dependency files first (better Docker cache)
COPY package.json package-lock.json* ./
RUN npm install

# Copy source code and build
COPY . .

# Set the API URL at build time (nginx will serve static files)
# In Docker Compose, the frontend calls the backend via the service name
ARG VITE_API_BASE_URL=http://localhost:3001
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:1.27-alpine

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built files from Stage 1
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
