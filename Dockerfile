# Production image
FROM node:25-alpine AS production

WORKDIR /usr/src/app

COPY . .

ARG VCS_REF=development
ENV SPARQ_BUILD_REVISION=${VCS_REF}
LABEL org.opencontainers.image.revision=${VCS_REF}

# Reject assets that would be blocked by the production CSP before publishing.
RUN node tests/csp-assets.cjs && node tests/render-smoke.cjs

# Start
CMD ["node", "server.mjs"]
