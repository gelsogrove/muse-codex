---
description: Controlla che requisiti, task, specifiche, harness e slide del corso dicano la stessa cosa del codice
argument-hint: (facoltativo) documenti, oppure harness e corso
---

Controlla l'allineamento del progetto. Si lancia prima di ogni edizione del corso e dopo qualche task: niente lo fa da solo. È un controllo: non correggere niente.

1. Lancia i controlli che non chiedono giudizio e riporta l'esito vero di ognuno:
   - `openspec validate --specs --strict`: le specifiche sono scritte nella forma giusta;
   - `node docs/harness-slide/build.mjs`: il corso si genera senza errori dai file del repository;
   - `npm run test:hooks`: gli hook bloccano ancora ciò che devono bloccare.
2. Avvia insieme, in parallelo, due agenti `alignment-checker`: uno con l'ambito «documenti», uno con l'ambito «harness e corso». Se qui sotto è indicato un ambito solo, avvia solo quello.
3. Metti insieme i due rapporti in un solo elenco, ordinato per gravità e diviso in due gruppi:
   - corregge Claude: `docs/`, `openspec/specs/`, `.claude/` (esclusi i permessi e gli hook di `.claude/settings.json`), `README.md` e il corso (`docs/harness-slide/lessons.mjs` e `page.html`), in una pull request a parte o nella sessione che l'utente indica;
   - corregge l'utente: `CLAUDE.md`, i permessi e gli hook di `.claude/settings.json`, i file `.env`. Per questi proponi il testo.
4. Chiudi con il conteggio delle voci (falso, vecchio, manca) e con ciò che nessuno ha potuto verificare. Poi chiedi all'utente quali voci correggere: le correzioni seguono il flusso di sempre, con il loro branch e la loro pull request.

Un rapporto di un agente non è una prova: prima di proporre una correzione, apri il file e controlla la riga.

Ambito, se indicato: $ARGUMENTS
