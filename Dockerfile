# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8787
ENV HOST=0.0.0.0
ENV SMARTATTEND_DATA_FILE=/data/attendance.json
COPY package.json ./
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/src/constants ./src/constants
COPY --from=build /app/src/data ./src/data
COPY --from=build /app/src/services/attendanceCore.js ./src/services/attendanceCore.js
COPY --from=build /app/src/utils ./src/utils
EXPOSE 8787
# Mount a persistent volume at /data (or set SMARTATTEND_DATA_FILE) so shared
# attendance data survives restarts and redeploys.
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.js"]
