# Prenotazione visite del Museo del Codex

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

3. Apri <http://localhost:5173/stato>: la pagina mostra `ok`. La pagina dei visitatori è <http://localhost:5173>. Le email di prova si leggono su <http://localhost:8025>: non ne parte mai una vera.

4. Crea un amministratore. Il comando mostra la password una volta sola; rilancialo per cambiarla:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/createAdmin.js <nome-utente>
   ```

   Entra da <http://localhost:5173/admin>, con Chrome o Firefox.

5. Se vuoi, aggiungi cinque guide di esempio. Sono inventate: solo per lo sviluppo. Se lo rilanci non le duplica:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/seedGuides.js
   ```

## Email vere

`docker-compose.yml` serve solo per lo sviluppo e manda ogni email alla casella di prova, qualunque cosa ci sia in `.env`. Per mandarle davvero, dove il museo installerà l'applicazione il processo `api` deve ricevere:

- `SMTP_HOST` e `SMTP_PORT`: il servizio di posta. Senza `SMTP_HOST` l'API parte e non manda email;
- `SMTP_USER` e `SMTP_PASSWORD`, sempre insieme: l'accesso al servizio, su una connessione cifrata;
- `MAIL_FROM`: l'indirizzo da cui partono le email.

## Corso sull'harness

Serve Node.js 22.13 o successivo. Lancia il comando e apri <http://localhost:8765>:

```bash
npm run course
```
