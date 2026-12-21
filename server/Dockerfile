FROM docker.io/library/node:22-alpine
WORKDIR /app
COPY server ./server
COPY site ./site
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data STATIC_DIR=/app/site
RUN mkdir -p /data
EXPOSE 8080
CMD ["node", "server/index.mjs"]
