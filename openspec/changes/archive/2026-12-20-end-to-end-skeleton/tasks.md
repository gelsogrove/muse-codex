## 1. Preparazione

- [x] 1.1 Eseguire `npm run test:unit`: i test esistenti passano
- [x] 1.2 Installare le dipendenze elencate nel design

## 2. Backend: dominio e caso d'uso (TDD)

- [x] 2.1 Test di `checkHealth` con porta finta (ok e non disponibile), visto fallire
- [x] 2.2 `domain/health.ts`, `ports/databasePing.ts`, `application/checkHealth.ts`

## 3. Backend: adapter

- [x] 3.1 Route `GET /health` con test Supertest (200, 503, nessun dettaglio interno)
- [x] 3.2 Adapter PostgreSQL con timeout e test di integrazione
- [x] 3.3 Documentazione Swagger su `/api-docs`
- [x] 3.4 `server.ts` con configurazione da variabili d'ambiente

## 4. Frontend

- [x] 4.1 Vite con proxy `/api` verso il backend
- [x] 4.2 `frontend/src/api/health.ts` con test
- [x] 4.3 Pagina di stato con test dei tre stati

## 5. Ambiente

- [x] 5.1 `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `db/init/`
- [x] 5.2 Script `build` per backend e frontend
- [x] 5.3 `docker compose up` e controllo di 200 e 503

## 6. End-to-end e documentazione

- [x] 6.1 Test Playwright che apre la pagina e verifica `ok`
- [x] 6.2 `docs/setup.md`, `README.md` e stato del task in `docs/jira/`
- [x] 6.3 Eliminare gli esempi `hello` e i loro test (se autorizzato)
