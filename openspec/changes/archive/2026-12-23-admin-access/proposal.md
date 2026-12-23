## Why

L'area amministrativa non esiste ancora, e nessuna delle sue funzioni può nascere senza un accesso: calendario, guide, prezzi, prenotazioni e statistiche (`TASK-EPIC03-TASK02`-`TASK07`) chiedono tutte che il server rifiuti chi non è amministratore. Questo task (`TASK-EPIC03-TASK01`) costruisce l'accesso e il controllo che le altre useranno.

## What Changes

- L'amministratore entra da `/admin` con nome utente e password, ed esce con un pulsante.
- Il backend rifiuta ogni richiesta a `/admin/**` senza una sessione valida da amministratore. Il controllo sta in un punto solo: un endpoint nuovo lo eredita, non lo riscrive.
- Dopo 5 tentativi falliti in 15 minuti il nome utente è bloccato per il resto dei 15 minuti.
- Un comando crea l'amministratore, o gli cambia la password. Non esistono credenziali predefinite.
- Dopo l'accesso si vede una pagina minima: le schermate dei disegni sono di altri task.
- Il database ha le sue prime tabelle, create da migrazioni che partono con l'API.
- I test end-to-end girano su un ambiente loro, ricreato da zero a ogni lancio.

## Capabilities

### New Capabilities

- `admin-access`: accesso, sessione, uscita, limite ai tentativi, protezione dell'area amministrativa, creazione dell'amministratore e pagina di accesso.

### Modified Capabilities

- `local-environment`: si aggiungono le migrazioni all'avvio e l'ambiente separato per i test end-to-end. I requisiti esistenti non cambiano.

## Impact

- **Codice:** `backend/src/`, `backend/migrations/` (nuova), `frontend/src/`, `e2e/`.
- **API nuove:** `POST /session`, `DELETE /session`, `GET /admin/me`. `GET /health` non cambia.
- **Configurazione:** `docker-compose.yml` (porte configurabili), `playwright.config.ts`, `package.json`, `jest.config.js`.
- **Dipendenze:** solo `sass`, di sviluppo. Accesso, sessioni e migrazioni usano Node, Express e PostgreSQL.
- **Test esistenti:** `app.test.ts` cambia solo nella preparazione (domanda 5 del design).
- **Documentazione:** `README.md`, `.claude/todo.md` e, dopo la conferma, `docs/prd/requisiti.md`.
- **Fuori ambito:** accesso dell'operatore (`TASK-EPIC04-TASK01`), schermate e menu dell'area amministrativa, gestione degli utenti da interfaccia, recupero della password da soli, shadcn/ui, messa in produzione.
