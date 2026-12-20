# Avviare il progetto in locale

Questa configurazione è solo per lo sviluppo: non va usata in produzione.

## Cosa serve

- Node.js 22.13 o successivo
- Docker con `docker compose`

## Primo avvio

1. Installa le dipendenze:

   ```bash
   npm install
   ```

2. Crea il file `.env` nella radice, partendo da `.env.example`, e controlla che contenga queste variabili:

   | Variabile | A cosa serve |
   |---|---|
   | `POSTGRES_USER` | utente del database |
   | `POSTGRES_PASSWORD` | password del database: usa solo lettere e numeri, perché entra in un indirizzo |
   | `POSTGRES_DB` | nome del database di sviluppo |
   | `DATABASE_URL_TEST` | database dei test di integrazione: `postgres://<utente>:<password>@localhost:5433/app_test` |
   | `DB_HOST_PORT` | facoltativa: porta del database sul computer, 5433 se manca |

   Il file `.env` non va mai committato.

3. Avvia i tre servizi:

   ```bash
   docker compose up --build
   ```

4. Apri <http://localhost:5173>: la pagina mostra `ok`.

## Indirizzi

| Cosa | Indirizzo |
|---|---|
| Pagina web | <http://localhost:5173> |
| Stato dell'API | <http://localhost:3000/health> |
| Documentazione Swagger | <http://localhost:3000/api-docs> |
| Database | `localhost:5433` |

`/health` risponde 200 se il database è raggiungibile, 503 altrimenti.

## Dopo una modifica al codice

Il codice è copiato dentro l'immagine, quindi va ricostruita:

```bash
docker compose up --build
```

## Test

| Comando | Cosa serve |
|---|---|
| `npm run test:unit` | niente |
| `npm run test:integration` | il database avviato e `DATABASE_URL_TEST` in `.env` |
| `npm run test:e2e` | il browser, installato una volta con `npx playwright install chromium`; se i servizi non sono accesi li avvia da solo |

I test end-to-end riusano i servizi già accesi: dopo una modifica al codice esegui prima `docker compose up --build`, altrimenti provano la versione vecchia.

## Problemi comuni

- **Compose dice che una variabile manca:** aggiungila in `.env`.
- **Il database dei test non esiste, o la password viene rifiutata:** il database si inizializza solo la prima volta. Per ricrearlo da zero, **cancellando tutti i dati locali**:

  ```bash
  docker compose down -v
  ```

- **Porta già occupata:** per il database imposta `DB_HOST_PORT`; le porte 3000 e 5173 devono essere libere.
