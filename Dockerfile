FROM node:20-alpine

WORKDIR /app

# Install backend dependencies first for better layer caching
COPY server/package.json ./server/
RUN cd server && npm install --omit=dev

# Copy full application
COPY . .

# Persist SQLite database
RUN mkdir -p /app/server/data

ENV PORT=3004
EXPOSE 3004

CMD ["node", "server/server.js"]
