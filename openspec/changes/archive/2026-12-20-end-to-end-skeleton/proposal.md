## Why

Oggi il repository contiene solo due "hello world" verificati da test: niente si avvia. Prima di qualunque funzionalità del museo serve uno scheletro in cui frontend, backend e database partono insieme e una chiamata li attraversa tutti (`TASK-EPIC01-TASK01`).

## What Changes

- `docker compose up` avvia tre servizi: `db` (PostgreSQL), `api` (backend) e `web` (frontend).
- Il backend espone `GET /health`: 200 con `{ "status": "ok" }` se il database è raggiungibile, 503 altrimenti.
- Il frontend ha una pagina che chiama `/health` e mostra il risultato.
- Un test end-to-end apre la pagina e verifica il messaggio `ok`.
- `docs/setup.md` spiega come avviare il progetto.
- Gli esempi `hello` di backend e frontend vengono sostituiti (vedi domanda aperta nel design).

## Capabilities

### New Capabilities

- `health-check`: l'endpoint `GET /health` e il suo comportamento con database raggiungibile o no.
- `status-page`: la pagina web che mostra lo stato del sistema.
- `local-environment`: l'avvio dei tre servizi in locale e la sua documentazione.

### Modified Capabilities

Nessuna: non esistono ancora specifiche.

## Impact

- **Codice:** `backend/src/`, `frontend/`, `e2e/`.
- **Nuovi file:** `docker-compose.yml`, `Dockerfile`, `.dockerignore`, `db/init/`, `vite.config.ts`, `docs/setup.md`.
- **File modificati:** `package.json`, `tsconfig*.json`, `playwright.config.ts`, `jest.config.js`, `README.md`.
- **Dipendenze:** Express, `pg`, Swagger UI, Vite, Supertest (elenco nel design).
- **Fuori ambito:** qualunque funzionalità del museo, schema del database, autenticazione, traduzioni.
