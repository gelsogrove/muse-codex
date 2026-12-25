# Prenotazione visite guidate del Museo del Codex

Serve solo Docker. Configurazione per lo sviluppo, non per la produzione.

1. Crea il file `.env`:

   ```bash
   cp -n .env.example .env
   ```

   Devono esserci `POSTGRES_USER`, `POSTGRES_PASSWORD` (solo lettere e numeri) e `POSTGRES_DB`.

2. Avvia:

   ```bash
   docker compose up --build
   ```

3. Apri <http://localhost:5173/stato>: la pagina mostra `ok`. La pagina dei visitatori è <http://localhost:5173>.

4. Crea un amministratore. Il comando mostra la password una volta sola; rilancialo per cambiarla:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/createAdmin.js <nome-utente>
   ```

   Entra da <http://localhost:5173/admin>, con Chrome o Firefox.

5. Se vuoi, aggiungi cinque guide di esempio. Sono inventate: solo per lo sviluppo. Se lo rilanci non le duplica:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/seedGuides.js
   ```

## Corso sull'harness

Serve Node.js 22.13 o successivo. Lancia il comando e apri <http://localhost:8765>:

```bash
npm run course
```
