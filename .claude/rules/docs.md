---
paths:
  - "docs/**"
---

# Documentazione (`docs/`)

Questa regola vale per i file dentro `docs/`. La documentazione deve essere scritta in italiano.

## Struttura

- `prd/prd.md`: il PRD (Product Requirements Document, il documento dei requisiti del prodotto), cioè cosa costruiamo e perché.
- `prd/`: un file per sezione del PRD (ruoli, obiettivi, glossario, flussi, requisiti).
- `prd/glossario.md` definisce il vocabolario del progetto: gli altri documenti devono utilizzare gli stessi termini.
- Le istruzioni per avviare il progetto in locale stanno nel `README.md` nella radice, non in `docs/`.
- Le schermate non stanno in `docs/`: i disegni sono nel canvas indicato in `prd/prd.md`. Se il canvas non è raggiungibile, dirlo.
- `jira/`: epiche e task simulati, con l'indice in `jira/README.md`.
- `harness-slide/`: il corso sull'harness. `build.mjs` genera `index.html` dai file veri del repository: si modificano `lessons.mjs` (i testi) e `page.html` (la pagina), mai `index.html`, che non sta in Git. Come avviarlo è nel `README.md`.

## PRD

- Il PRD è un indice: `prd/prd.md` contiene solo la sintesi, i link alle sezioni e le cose ancora da analizzare. I dettagli stanno negli altri file di `prd/`.
- Il PRD descrive in prosa ciò che l'utente ha richiesto e deciso.
- Non aggiungere requisiti, criteri o dettagli tecnici che l'utente non ha richiesto.
- Se manca un'informazione, non inventarla: chiedere chiarimenti all'utente in chat.
- Distinguere chiaramente requisiti confermati, ipotesi e aspetti ancora da decidere. Le ipotesi non devono essere presentate come decisioni.
- `prd/requisiti.md` raccoglie le regole del sistema già decise, senza identificativi né codici di risposta.
- Lo schema del database e gli endpoint API non devono essere copiati nel PRD: descrivono l'implementazione, non il prodotto.
- Ogni modifica ai requisiti deve essere riportata nella sezione pertinente.

## Formato e stile

- Utilizzare titoli in sentence case (maiuscola solo sulla prima parola).
- Un argomento principale per file.
- Scrivere in modo chiaro, sintetico e comprensibile anche a chi non ha sviluppato quella funzionalità.
- Utilizzare elenchi puntati per informazioni facilmente consultabili.
- Utilizzare tabelle solo quando facilitano il confronto o la consultazione.
- Utilizzare esempi concreti quando aiutano a chiarire un comportamento.
- Mantenere una terminologia coerente in tutti i documenti.
- Evitare abbreviazioni e acronimi non spiegati alla prima occorrenza.

## Manutenzione e coerenza

- Niente duplicati: se un'informazione è già documentata, collegarla tramite link relativo.
- Quando cambia un comportamento, aggiornare il documento che lo descrive nello stesso lavoro.
- Non lasciare documentazione obsoleta dopo una modifica al codice.
- Verificare che i link interni funzionino dopo aver spostato o rinominato file.
- Non documentare funzionalità non ancora implementate come se fossero già disponibili.

## Documentazione tecnica

- Le istruzioni di setup devono essere verificabili e riproducibili.
- Indicare prerequisiti, versioni richieste e comandi effettivi.
- Non inserire credenziali, password, token o altri segreti.
- Utilizzare nomi di file, percorsi e comandi coerenti con il repository.
- Prima di documentare un comportamento tecnico, verificare che corrisponda all'implementazione corrente.

## Principio generale

La documentazione deve rappresentare lo stato reale e condiviso del progetto: niente informazioni inventate, duplicate o obsolete. Ogni modifica al prodotto deve mantenere allineata la documentazione.
