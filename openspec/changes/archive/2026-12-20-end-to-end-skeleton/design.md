## Context

- Un solo `package.json` in radice, con `backend/src/` e `frontend/src/`. Jest, ESLint, TypeScript e Playwright sono già configurati.
- Docker è installato. La porta 5432 della macchina è già occupata (Postgres locale e un altro container).
- `.env` e `.env.example` esistono. I permessi di Claude non consentono di leggerli né di scriverli.

## Goals / Non-Goals

**Goals:**
- Una catena pagina → API → database che si avvia con un comando.
- Uno scheletro che segua già le regole del progetto (esagonale, TDD, `frontend/src/api/`), da usare come modello.

**Non-Goals:**
- Funzionalità del museo, tabelle e migrazioni, autenticazione, traduzioni, deploy in produzione.

## Decisions

**1. Un solo `package.json` e un solo `Dockerfile`** per `api` e `web`, con comandi diversi.
Alternativa: un pacchetto per parte. Più ordinato quando crescono, ma oggi richiederebbe di rifare la configurazione appena fatta.

**2. Backend esagonale minimo.**
`domain/health.ts`, `ports/databasePing.ts`, `application/checkHealth.ts` (TDD), `adapters/inbound/http/`, `adapters/outbound/postgres/`, `server.ts`.
Alternativa: una sola route con la query dentro. Più corta, ma viola `.claude/rules/backend.md`.

**3. Il controllo del database ha un timeout di 2 secondi** ed esegue `SELECT 1`. Senza timeout un database irraggiungibile farebbe restare la richiesta appesa invece di rispondere 503.

**4. Il frontend chiama `/api/health`** e il server di Vite inoltra a `api`. Così non serve configurare CORS. La chiamata sta in `frontend/src/api/`. La pagina ha tre stati: caricamento, `ok`, non disponibile.

**5. Nessuna password nel repository.** Compose richiede le variabili (`${POSTGRES_PASSWORD:?...}`) e si ferma con un messaggio se mancano. Niente valori predefiniti per i segreti.

**6. Porte solo su `127.0.0.1`.** Database su 5433 (configurabile con `DB_HOST_PORT`), API su 3000, web su 5173.

**7. Container eseguiti con l'utente `node`, non root.**

**8. Documentazione Swagger** di `/health` su `/api-docs`. La definizione di "finito" la richiede per ogni modifica alle API.

**9. Test.**
- Unitari: caso d'uso con una porta finta; route con Supertest; componente con Testing Library.
- Integrazione: l'adapter PostgreSQL contro un database vero e separato, `app_test`, creato da `db/init/`. La stringa arriva da `DATABASE_URL_TEST`; il comando di test carica `.env` se presente, senza stamparlo.
- End-to-end: Playwright avvia `docker compose up` se lo stack non è già attivo.

**10. Build.** `npm run build` compila il backend con `tsc` e il frontend con Vite.

**Dipendenze nuove.**
Runtime: `express`, `pg`, `swagger-ui-express`.
Sviluppo: `vite`, `@vitejs/plugin-react`, `supertest`, `@types/express`, `@types/pg`, `@types/supertest`, `@types/swagger-ui-express`.

**Download necessari.** Pacchetti npm; immagini `postgres:16-alpine` e `node:22-alpine` da Docker Hub; il browser Chromium di Playwright (qualche centinaio di MB).

## Risks / Trade-offs

- [`.env` non contiene le variabili attese] → Compose si ferma dicendo quale manca. La aggiunge l'utente.
- [Claude non può aggiornare `.env.example`] → il criterio resta "parziale" finché l'utente non lo controlla o non cambia i permessi.
- [Lo script di `db/init/` gira solo alla creazione del volume] → `docs/setup.md` spiega come ricreare il volume.
- [Lo stack in Docker è di sviluppo] → non va usato in produzione; lo si dichiara in `docs/setup.md`.

## Migration Plan

Nessuna migrazione: non esistono dati né schema. Per tornare indietro si elimina il branch.

## Open Questions

Ognuna ha un'ipotesi: vale se non viene corretta.

1. **`.env.example`.** Servono i nomi `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL_TEST` e, facoltativo, `DB_HOST_PORT`. Ipotesi: l'utente controlla `.env.example` e `.env` e aggiunge quelli mancanti.
2. **Traduzioni.** La regola del frontend chiede cinque lingue. Ipotesi: lo scheletro usa testi tecnici fissi; le traduzioni arrivano con il task sulle lingue.
3. **Corpo del 503.** Il task non lo indica. Ipotesi: `{ "status": "unavailable" }`.
4. **Copertura 80%.** Nessuno script la misura. Ipotesi: fuori da questo task.
5. **Esempi `hello`.** Ipotesi: vengono eliminati insieme ai loro test, sostituiti da quelli di `/health`. Serve autorizzazione, perché sono test esistenti.
6. **Swagger.** Il task non lo cita, la definizione di "finito" sì. Ipotesi: si include.
