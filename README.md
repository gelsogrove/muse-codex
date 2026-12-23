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

3. Apri <http://localhost:5173>: la pagina mostra `ok`.

## Corso sull'harness

Serve Node.js 22.13 o successivo. Lancia il comando e apri <http://localhost:8765>:

```bash
npm run course
```
