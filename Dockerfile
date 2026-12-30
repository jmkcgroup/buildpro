FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ARG STRAPI_URL
ARG NEXT_PUBLIC_CEO_URL
ARG NEXT_PUBLIC_PM_URL
ARG NEXT_PUBLIC_APM_URL
ARG NEXT_PUBLIC_SAFETY_URL
ARG NEXT_PUBLIC_QUALITY_URL
ARG NEXT_PUBLIC_CONTRACTOR_URL
ARG NEXT_PUBLIC_GATE_URL
ARG NEXT_PUBLIC_SUPERVISOR_URL
ARG NEXT_PUBLIC_SENIOR_URL
ARG NEXT_PUBLIC_JUNIOR_URL
ARG NEXT_PUBLIC_STOCK_URL
ARG NEXT_PUBLIC_ACCOUNTANT_URL
RUN mkdir -p public && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV TZ=Asia/Kolkata
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
