# virtalks-demo

API Node.js con ingesta web, embeddings de Gemini y búsqueda semántica sobre PostgreSQL + pgvector.

## Ejecutar con Docker

1. Crea tu archivo de variables:

```bash
cp .env.example .env
```

2. Edita `.env` y configura al menos `GEMINI_API_KEY`.

3. Levanta servicios:

```bash
docker compose up --build
```

La API queda disponible en `http://localhost:3000`.

## Endpoints

- `GET /health`
- `POST /ingest`
  - Body JSON: `{ "url": "https://ejemplo.com" }`
- `POST /ask`
  - Body JSON: `{ "question": "Tu pregunta" }`

## Base de datos

- Se usa la imagen `pgvector/pgvector:pg17`.
- El script `docker/init/01-init.sql` crea extensión `vector`, tabla `documents` e índices.
- Los datos persisten en el volumen `db_data`.

## Reinicio desde cero

```bash
docker compose down -v
docker compose up --build
```
