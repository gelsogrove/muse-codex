# Gestionale prenotazioni visite guidate

Applicazione web per prenotare le visite guidate di un museo e gestirne date, posti e prenotazioni.

Il progetto è anche un esempio didattico per imparare a usare Claude Code con regole, skill, agenti e test.

## Documentazione

- [PRD](docs/prd/prd.md): cosa costruiamo e perché.
- [Task](docs/jira/README.md): epiche e task, con il loro stato.
- [Setup](docs/setup.md): come avviare il progetto in locale.

## Avvio

```bash
npm install
```

```bash
docker compose up --build
```

Prima del secondo comando servono le variabili in `.env`: vedi [Setup](docs/setup.md). La pagina è su <http://localhost:5173>.

## Script

| Comando | Cosa fa |
|---|---|
| `npm run build` | controlla i tipi e compila backend e frontend in `dist/` |
| `npm run lint` | controlla il codice con ESLint |
| `npm run test:unit` | test unitari di backend e frontend (Jest) |
| `npm run test:integration` | test di integrazione: serve il database avviato |
| `npm run test:e2e` | test end-to-end (Playwright): serve il browser, installato con `npx playwright install chromium` |

## Livello agentico

Il progetto è configurato per lavorare con Claude Code:

- [CLAUDE.md](CLAUDE.md): stack, regole generali e definizione di finito.
- [Regole](.claude/rules/): regole per frontend, backend, test e documentazione, attive sui file giusti.
- [Agenti](.claude/agents/): revisione del codice e controllo di sicurezza.
- [Skill](.claude/skills/): procedure che Claude usa da solo, come la creazione di un componente.
- [Comandi](.claude/commands/): azioni che lanci tu con `/nome`, per esempio `/verify`, `/review` e `/deliver`.
- [Hook](.claude/hooks/README.md): controlli automatici sulle modifiche ai file `.env`.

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
