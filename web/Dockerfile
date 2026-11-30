# Imagen de la interfaz web de Stock Core: compila con Node y sirve los archivos con nginx.
# La usa el servicio «web» de docker-compose.yml. No contiene ninguna clave: todo lo sensible está en la API.

# --- Etapa 1: compilación ---
FROM node:20-alpine AS compilacion
WORKDIR /app

# Primero solo las dependencias, para que Docker reutilice la instalación entre compilaciones.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Etapa 2: servidor ---
FROM nginx:1.27-alpine AS final
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilacion /app/dist /usr/share/nginx/html
EXPOSE 80
