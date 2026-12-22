# Gestionale prenotazioni visite guidate

Applicazione web per prenotare le visite guidate di un museo e gestirne date, posti e prenotazioni.

Il progetto è anche un esempio didattico per imparare a usare Claude Code con regole, skill, agenti e test.

## Documentazione

- [PRD](docs/prd/prd.md): cosa costruiamo e perché.
- [Task](docs/jira/README.md): epiche e task, con il loro stato.
- [Corso sull'harness](#corso-sullharness): il livello agentico spiegato un pezzo alla volta.

## Avvio

Questa configurazione è solo per lo sviluppo: non va usata in produzione.

### Cosa serve

- Node.js 22.13 o successivo
- Docker con `docker compose`
- Per lavorare con Claude Code: `jq`, senza il quale gli hook bloccano ogni modifica ai file, e la CLI `openspec`, solo se usi lo spec-driven

### Primo avvio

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
   | `DB_HOST_PORT` | facoltativa: porta del database sul computer, 5433 se manca |

   Il file `.env` non va mai committato.

3. Avvia i tre servizi:

   ```bash
   docker compose up --build
   ```

4. Apri <http://localhost:5173>: la pagina mostra `ok`.

### Indirizzi

| Cosa | Indirizzo |
|---|---|
| Pagina web | <http://localhost:5173> |
| Stato dell'API | <http://localhost:3000/health> |
| Documentazione Swagger | <http://localhost:3000/api-docs> |
| Database | `localhost:5433` |

`/health` risponde 200 se il database è raggiungibile, 503 altrimenti.

### Dopo una modifica al codice

Il codice è copiato dentro l'immagine, quindi va ricostruita:

```bash
docker compose up --build
```

## Script

| Comando | Cosa fa |
|---|---|
| `npm run build` | controlla i tipi e compila backend e frontend in `dist/` |
| `npm run lint` | controlla il codice con ESLint |
| `npm run test:unit` | test unitari di backend e frontend (Jest): non serve altro |
| `npm run test:coverage` | copertura dei test: fallisce se backend o frontend sono sotto l'80% di righe coperte |
| `npm run test:e2e` | test end-to-end (Playwright): serve il browser, installato una volta con `npx playwright install chromium`; se i servizi non sono accesi li avvia da solo |

I test end-to-end riusano i servizi già accesi: dopo una modifica al codice esegui prima `docker compose up --build`, altrimenti provano la versione vecchia.

Su GitHub gli stessi controlli partono da soli a ogni pull request: sono in [verify.yml](.github/workflows/verify.yml).

## Problemi comuni

- **Compose dice che una variabile manca:** aggiungila in `.env`.
- **La password del database viene rifiutata:** il database si inizializza solo la prima volta. Per ricrearlo da zero, **cancellando tutti i dati locali**:

  ```bash
  docker compose down -v
  ```

- **Porta già occupata:** per il database imposta `DB_HOST_PORT`; le porte 3000 e 5173 devono essere libere.

## Livello agentico

Il progetto è configurato per lavorare con Claude Code:

- [CLAUDE.md](CLAUDE.md): stack, regole generali e definizione di finito.
- [Regole](.claude/rules/): regole per frontend, backend, test e documentazione, attive sui file giusti.
- [Agenti](.claude/agents/): orchestrazione, analisi, sviluppo, revisione del codice e controllo di sicurezza. Per lavorare su un task: `/dev-orchestrator`.
- [Skill](.claude/skills/): procedure che Claude usa da solo, come la creazione di un componente.
- [Comandi](.claude/commands/): azioni che lanci tu con `/nome`, per esempio `/verify`, `/review` e `/dev-orchestrator`.
- [Hook](.claude/hooks/README.md): controlli automatici sulle modifiche ai file `.env` e a `CLAUDE.md`, e sull'apertura delle pull request.

```mermaid
flowchart TD
    CM["CLAUDE.md<br/>Sempre caricato, a ogni sessione"]
    CM --> RU["rules/<br/>Per cartella"]
    CM --> SK["skills/<br/>Su richiesta"]
    CM --> AG["agents/<br/>Lavoro isolato"]
    CM --> CO["commands/<br/>Comando /nome"]
    ST["settings.json<br/>Permessi e hook"]
    MC[".mcp.json<br/>Servizi esterni"]
    RU ~~~ ST
    AG ~~~ MC

    classDef sempre fill:#EEEDFE,stroke:#534AB7,color:#3C3489
    classDef quando fill:#E1F5EE,stroke:#0F6E56,color:#085041
    classDef config fill:#F1EFE8,stroke:#5F5E5A,color:#2C2C2A
    class CM sempre
    class RU,SK,AG,CO quando
    class ST,MC config
```

Viola: sempre. Verde acqua: quando serve. Grigio: configurazione.

Le cose ancora da fare sono in [.claude/todo.md](.claude/todo.md).

## Schermate

I disegni delle schermate non sono nel repository: stanno dentro un artifact di Claude (un canvas privato), indicato nel [PRD](docs/prd/prd.md). Se il link chiede il login, chiedi a Claude di aprire l'artifact «Museo del Codex - prenotazione visite».

## Corso sull'harness

`docs/harness-slide/` contiene un corso interattivo sul livello agentico: lo spiega un pezzo alla volta e mostra i file veri del repository. Lo genera uno script Node, senza altre dipendenze.

Per seguirlo, avvia il server e apri <http://localhost:8765>:

```bash
npm run course
```

La pagina si rigenera e si ricarica da sola quando cambiano i file che mostra. Per generarla una volta sola, senza server:

```bash
node docs/harness-slide/build.mjs
```

Il corso si modifica in `lessons.mjs` (i testi delle lezioni) e in `page.html` (la pagina): `index.html` viene riscritto a ogni generazione.
