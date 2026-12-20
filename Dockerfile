# Development image shared by the api and web services.
FROM node:22-alpine

# Git hooks are useless inside the container.
ENV HUSKY=0

WORKDIR /app
RUN chown node:node /app
# Never run the application as root.
USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node tsconfig.json tsconfig.build.json vite.config.mts ./
COPY --chown=node:node backend ./backend
COPY --chown=node:node frontend ./frontend
RUN npm run build:api
