# Multi-stage build: install -> build -> nginx serving the static Vite output.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Inlined into the bundle at build time.
# The backend URL as seen from the user's browser. VITE_USE_MOCK_API=true builds a
# frontend-only demo that uses the in-browser mock API instead.
ARG VITE_API_BASE_URL=http://localhost:8080/api
ARG VITE_USE_MOCK_API=false
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_USE_MOCK_API=$VITE_USE_MOCK_API
RUN npm run build

FROM nginx:alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
