# syntax=docker/dockerfile:1
FROM node:24.22.3-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29.8-alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/prez/browser /usr/share/nginx/html
RUN mkdir -p /tmp/client_body /tmp/proxy_temp /tmp/fastcgi_temp /tmp/uwsgi_temp /tmp/scgi_temp \
    && chown -R nginx:nginx /tmp /usr/share/nginx/html
USER nginx
EXPOSE 8080
