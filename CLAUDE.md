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

- Quando parli con me parla in Italiano ma i commenti nel codice scrivili in inglese
- Rules, skill, agenti, comandi, permessi e hook stanno in `.claude/`.
- I requisiti sono in `docs/prd/`.
- Ciò che è già realizzato è descritto in `openspec/specs/`. Se si contraddice con i requisiti, chiedi sempre.
- Prima di modificare il codice, analizza la struttura esistente e le dipendenze coinvolte.
- KISS: fai la cosa più semplice che funziona. Niente file, opzioni o spiegazioni in più se non servono.
- Non introdurre funzionalità o dipendenze non richieste, né codice duplicato o funzioni inutilizzate.
- Non modificare i test per farli passare: correggi il codice. Modifica i test solo previa autorizzazione.
- I segreti stanno solo in `.env`, che non va mai committato. Non leggere né stampare MAI `.env`. Nel repository c'è solo `.env.example`, con valori fittizi.
- File temporanei e script di prova si scrivono nella cartella temporanea della sessione e si cancellano a fine lavoro. Gli script che servono davvero restano e si documentano.
- Commit e push solo dopo una conferma esplicita. Le pull request usano `.github/PULL_REQUEST_TEMPLATE.md`.
- Se una mia richiesta contraddice un requisito già scritto in docs/prd/, non modificare il file: cita il requisito (file e riga), spiega il conflitto e aspetta la mia conferma esplicita.
- I task stanno in docs/jira/

## FLUSSO DI LAVORO

Ogni task ha il suo branch e finisce con una pull request:
Analisi → Piano ✋ → Codice con i test (TDD per la logica) → e2e → Review → Pull request ✋

Se l'utente chiede lo spec-driven, prepara il piano con OpenSpec (`/opsx:propose`).

## DEFINITION OF DONE

Un lavoro è finito solo quando:

- `npm run build`, `npm run lint`, `npm run test:unit` e `npm run test:e2e` passano
- la copertura dei test è almeno `80%`, sia per FE sia per BE (`npm run test:coverage`)
- la funzionalità rispetta gli `Acceptance Criteria` del task
- gli agenti `code-reviewer` e `security-reviewer` danno il via libera
- la documentazione `Swagger` è aggiornata, se cambiano le API
- `docs/` e `README.md` sono aggiornati (skill `update-docs`)
- se hai usato OpenSpec, la modifica è archiviata (`/opsx:archive`) e `openspec/specs/` è aggiornato
- la pull request è aperta con il template.
