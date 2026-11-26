# AppCenar (web)

Aplicación web (Node.js + Express + Handlebars + MongoDB) del proyecto final de ITLA.

## Base de datos
Necesitas un MongoDB en `127.0.0.1:27017` (Docker o instalado). Cada quien usa el suyo.
```bash
docker run -d --name appcenar-mongo -p 27017:27017 -v appcenar_mongo_data:/data/db --restart unless-stopped mongo:7
```

## Instalación
```bash
git clone <url-del-repo>
cd appcenar
npm install
copy .env.example .env.development
copy .env.example .env.qa
```
En `.env.qa` cambia `appcenar_dev` por `appcenar_qa`. En ambos, pon un `SESSION_SECRET` propio.

## Comandos
```bash
npm run seed      # roles y admin por defecto (base development)
npm run seed:qa   # lo mismo en qa
npm run dev       # http://localhost:3001 (development)
npm run qa        # ambiente qa
```
Admin por defecto: `admin` / `Admin123*`.

## Git
- Cada quien trabaja en su rama (`devYailyn`, `devPerla`, `devLuis`).
- Todo entra por Pull Request a `testing`. De `testing` pasa a `main` solo cuando probamos entre los tres.
- Prohibido subir o unir a `main` directamente.
- Nunca subir `.env.*` ni `node_modules`.