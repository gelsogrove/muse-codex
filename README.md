# Prenotazione visite del Museo del Codex

Per avviare l'applicazione serve solo Docker. Configurazione per lo sviluppo, non per la produzione.

1. Crea il file `.env`:

   ```bash
   cp -n .env.example .env
   ```

   Devono esserci `POSTGRES_USER`, `POSTGRES_PASSWORD` (solo lettere e numeri) e `POSTGRES_DB`.

2. Avvia:

   ```bash
   docker compose up --build
   ```

3. Apri <http://localhost:5173/stato>: la pagina mostra `ok`. La pagina dei visitatori è <http://localhost:5173>. Le email di prova si leggono su <http://localhost:8025>: non ne parte mai una vera. La documentazione delle API (Swagger) è su <http://localhost:3000/api-docs>.

   Se una porta è già occupata, cambiala con una variabile davanti al comando: `WEB_HOST_PORT` (pagina), `API_HOST_PORT` (API), `MAIL_HOST_PORT` (email di prova) o `DB_HOST_PORT` (database). Per esempio `WEB_HOST_PORT=8080 docker compose up --build`.

4. Crea un amministratore. Il comando mostra la password una volta sola; rilancialo per cambiarla:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/createAdmin.js <nome-utente>
   ```

   Entra da <http://localhost:5173/admin>, con Chrome o Firefox.

   L'operatore all'ingresso si crea allo stesso modo, con un nome utente diverso da quelli degli amministratori:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/createOperator.js <nome-utente>
   ```

   Entra da <http://localhost:5173/ingresso>. Nello stesso browser vale un accesso alla volta: chi entra come operatore prende il posto dell'amministratore, e viceversa.

   Da lì l'operatore scansiona il QR code con la fotocamera, o scrive il codice a mano. Il browser concede la fotocamera solo su `localhost` o con HTTPS: da un telefono vero la pagina va quindi servita con HTTPS, e senza fotocamera resta il codice a mano.

5. Se vuoi, aggiungi cinque guide di esempio. Sono inventate: solo per lo sviluppo. Se lo rilanci non le duplica:

   ```bash
   docker compose exec api node dist/backend/adapters/inbound/cli/seedGuides.js
   ```

## Email vere

`docker-compose.yml` serve solo per lo sviluppo e manda ogni email alla casella di prova, qualunque cosa ci sia in `.env`. Per mandarle davvero, dove il museo installerà l'applicazione il processo `api` deve ricevere:

- `SMTP_HOST` e `SMTP_PORT`: il servizio di posta. Senza `SMTP_HOST` l'API parte e non manda email;
- `SMTP_USER` e `SMTP_PASSWORD`, sempre insieme: l'accesso al servizio, su una connessione cifrata;
- `MAIL_FROM`: l'indirizzo da cui partono le email.

## Dati personali

Dodici mesi dopo la visita l'API toglie da sola nome, email e telefono del referente. Lo fa quando parte e poi ogni ora, quindi solo mentre è accesa; alla ripartenza recupera l'arretrato. Il resto della prenotazione resta: giorno, lingua, guida, persone per tariffa e totale servono alle statistiche; restano anche il codice del biglietto e l'identificativo della richiesta. Il sistema non può recuperare un dato tolto.

Il sistema non può cancellare:

- le copie delle email di conferma nel servizio di posta;
- i backup del database: se se ne ripristina uno vecchio, i dati tornano, e l'API li toglie di nuovo alla partenza;
- i PDF che i visitatori hanno scaricato.

Quello che resta non è anonimo: il codice del biglietto, confrontato con quelle email o con un backup, riporta a chi ha prenotato, compreso il numero di persone con disabilità del gruppo. Il museo deve eliminare le copie che ha, cioè email e backup, non oltre 12 mesi dopo la visita.

## Lavorare con l'harness

Per far lavorare Claude Code sul progetto, con i suoi comandi e i suoi controlli, servono anche:

- Node.js 22.13 o successivo e `npm install`: build, lint e test girano fuori da Docker;
- `jq`: senza, l'hook che protegge i file sensibili blocca ogni modifica di Claude;
- `gh`, la CLI di GitHub, per aprire le pull request;
- il browser dei test end-to-end: `npx playwright install chromium`;
- `openspec`, per lavorare in modo spec-driven e per controllare le specifiche quando si aggiorna la documentazione: `npm install -g @fission-ai/openspec@1.4.1`.

Prima di ogni edizione del corso, e dopo qualche task, lancia in Claude Code `/check-alignment`: controlla che requisiti, task, specifiche, harness e slide dicano la stessa cosa del codice. Niente lo fa da solo.

## Corso sull'harness

Serve Node.js 22.13 o successivo. Lancia il comando e apri <http://localhost:8765>:

```bash
npm run course
```

Le prove della lezione Evals sono in `evals/`, un file per prova: si fanno a mano, in una sessione nuova di Claude Code.
