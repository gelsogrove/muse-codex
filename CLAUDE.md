# PROGETTO

Applicazione web per la gestione delle prenotazioni delle visite guidate di un museo.

## TECH STACK

- Frontend: React con TypeScript, costruito con Vite, con SCSS (Sass); per l'area admin usa la libreria shadcn/ui (`frontend/`).
- Backend: Node.js con TypeScript e Express cartella `backend/`, con architettura esagonale
- API Documentation: `Swagger`
- Database: PostgreSQL.
- Infrastructure: Docker e Docker Compose.
- Unit Testing: Jest
- E2E Testing: Playwright

## REGOLE GENERALI

- Quando parli con me salutami per nome , mi chiamo Andrea
- Quando parli con me parla in Italiano ma i commenti nel codice scrivili in inglese
- Gli Skill sono definiti in `.claude/skills/`.
- Le regole specifiche di frontend e backend sono in `.claude/rules/`
- Gli agenti specializzati sono definiti in `.claude/agents/`.
- I comandi sono definiti in `.claude/commands/`.
- Permessi e hook sono in `.claude/settings.json`; gli script degli hook in `.claude/hooks/`.
- Le specifiche sono in `openspec/`: prima di scrivere codice proponi la modifica con `/opsx:propose`.
- La documentazione tecnica del progetto deve essere mantenuta in `docs/`. Struttura e formato sono in `.claude/rules/docs.md`.
- Le strategie e le regole relative all'utilizzo dei mock nei test sono definite in `.claude/rules/`.
- Prima di modificare il codice, analizza la struttura esistente e le dipendenze coinvolte.
- KISS: fai la cosa più semplice che funziona. Niente file, opzioni o spiegazioni in più se non servono.
- Non introdurre funzionalità o dipendenze non richieste.
- Evita codice duplicato, funzioni inutilizzate e file temporanei.
- Non modificare i test per farli passare: correggi il codice. Modifica i test solo previa autorizzazione.
- Ogni modifica alla struttura del database deve prevedere la relativa migration.
- Password, chiavi API e stringhe di connessione stanno solo nel file `.env`, che non va mai committato.
- Nel repository c'è solo `.env.example`, con i nomi delle variabili e valori fittizi. Non leggere né stampare MAI `.env`.
- Se la modifica cambia il modo di installare l'applicazione, aggiorna `README.md` nello stesso lavoro.

## DEFINITION OF DONE

- Un lavoro è finito quando `npm run build` e `npm run test:unit` e `npm run test:e2e` e `npm run lint` passano.
- Un lavoro è finito quando l'agente `code-reviewer` da il lascia passare
- Un lavoro è finito quando l'agente `security-reviewer` da il lascia passare
- La documentazione deve essere aggiornaata `docs/`
- La documentazione `Swagger` deve essere aggiornata per ogni modifica alle API.
- Test coverage `80%` sia per FE che per BE
- la feature sviluppata rispetta gli `Acceptance Criteria del task`
- Ogni modifica alla struttura del database deve includere la relativa migration.
- Ogni Pull Request deve utilizzare il template definito in `.github/PULL_REQUEST_TEMPLATE.md`
