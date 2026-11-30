# Production image
FROM node:25-alpine AS production

WORKDIR /usr/src/app

COPY . .

# Start
CMD ["node", "server.mjs"]
