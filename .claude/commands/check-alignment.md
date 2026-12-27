---
description: Controlla che requisiti, task, specifiche, harness e slide del corso dicano la stessa cosa del codice
argument-hint: (facoltativo) documenti, oppure harness e corso
---

Controlla l'allineamento del progetto. Si lancia prima di ogni edizione del corso e dopo qualche task: niente lo fa da solo. È un controllo: non correggere niente. L'unico file che può cambiare è `docs/harness-slide/index.html`, che si rigenera da solo.

1. Lancia i controlli che non chiedono giudizio e riporta l'esito vero di ognuno:
   - `openspec validate --specs --strict`: le specifiche sono scritte nella forma giusta;
   - `git hash-object docs/harness-slide/index.html`, poi `node docs/harness-slide/build.mjs`, poi di nuovo `git hash-object`: se l'impronta cambia, le slide non erano aggiornate ai file del repository. Lascia il file rigenerato e dillo;
   - `npm run test:hooks`: gli hook bloccano ancora ciò che devono bloccare.
2. Avvia insieme, in parallelo, due agenti `alignment-checker`: uno con l'ambito «documenti», uno con l'ambito «harness e corso». Se qui sotto è indicato un ambito solo, avvia solo quello.
3. Metti insieme i due rapporti in un solo elenco, ordinato per gravità e diviso per chi corregge:
   - Claude: `docs/`, `openspec/specs/`, `.claude/`, `README.md`;
   - l'utente: `CLAUDE.md`, i permessi di `.claude/settings.json`, i file `.env`. Per questi proponi il testo;
   - le slide: `docs/harness-slide/lessons.mjs` e `page.html`.
4. Chiudi con il conteggio delle voci (falso, vecchio, manca) e con ciò che nessuno ha potuto verificare. Poi chiedi all'utente quali voci correggere: le correzioni seguono il flusso di sempre, con il loro branch e la loro pull request.

Un rapporto di un agente non è una prova: prima di proporre una correzione, apri il file e controlla la riga.

Ambito, se indicato: $ARGUMENTS
