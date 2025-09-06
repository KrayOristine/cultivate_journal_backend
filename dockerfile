# Base image
FROM node:24-alpine

RUN corepack enable pnpm

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN pnpm install

# Copy source files
COPY . .

# Build TypeScript
RUN pnpm run build

# Expose port (adjust if needed)
EXPOSE 9532

# Start the server
CMD ["pnpm", "start"]
