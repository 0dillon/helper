FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HELPER_DATA_DIR=/data
COPY --from=build /app ./
RUN mkdir /data && chown node:node /data /app/.next
USER node
VOLUME /data
EXPOSE 3000
CMD ["npm", "start"]
