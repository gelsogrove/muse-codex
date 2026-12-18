---
paths:
  - "docs/**"
---

# Documentazione (`docs/`)

Questa regola si applica ai file dentro `docs/`. La documentazione deve essere scritta in italiano.

## 1. Struttura

- `prd.md`: il PRD, cioè cosa costruiamo e perché. È un indice: i dettagli stanno in `prd/`.
- `prd/`: un file per sezione del PRD (utenti, obiettivi, modello, flussi, requisiti).
- `prd/modello.md` definisce il vocabolario del progetto: gli altri documenti devono utilizzare gli stessi termini.
- `setup.md`: istruzioni per avviare il progetto in locale, con Docker e npm.
- `decisioni/`: una decisione per file, numerata progressivamente (`0001-architettura-esagonale.md`).

## 2. PRD

- Il PRD è un indice: `prd.md` contiene solo la sintesi e i link alle sezioni.
- Il PRD descrive in prosa ciò che l'utente ha richiesto e deciso.
- Non aggiungere requisiti, criteri o dettagli tecnici che l'utente non ha richiesto.
- Se manca un'informazione, non inventarla: chiedere chiarimenti all'utente in chat.
- Distinguere chiaramente requisiti confermati, ipotesi e aspetti ancora da decidere. Le ipotesi non devono essere presentate come decisioni.
- `prd/requisiti.md` raccoglie le regole del sistema già decise, senza identificativi né codici di risposta.
- Lo schema del database e gli endpoint API non devono essere copiati nel PRD: descrivono l'implementazione, non il prodotto.
- Ogni modifica ai requisiti deve essere riportata nella sezione pertinente.

## 3. Formato e stile

- Utilizzare titoli in sentence case.
- Un argomento principale per file.
- Scrivere in modo chiaro, sintetico e comprensibile anche a chi non ha sviluppato quella funzionalità.
- Utilizzare elenchi puntati per informazioni facilmente consultabili.
- Utilizzare tabelle solo quando facilitano il confronto o la consultazione.
- Utilizzare esempi concreti quando aiutano a chiarire un comportamento.
- Mantenere una terminologia coerente in tutti i documenti.
- Evitare abbreviazioni e acronimi non spiegati alla prima occorrenza.

## 4. Manutenzione e coerenza

- Niente duplicati: se un'informazione è già documentata, collegarla tramite link relativo.
- Quando cambia un comportamento, aggiornare il documento che lo descrive nello stesso lavoro.
- Non lasciare documentazione obsoleta dopo una modifica al codice.
- Verificare che i link interni funzionino dopo aver spostato o rinominato file.
- Non documentare funzionalità non ancora implementate come se fossero già disponibili.
- Non modificare decisioni precedentemente approvate senza esplicitarne il motivo.

## 5. Decisioni architetturali

- Ogni decisione significativa deve avere un documento dedicato in `decisioni/`.
- Utilizzare una numerazione progressiva e un titolo descrittivo.
- Descrivere il contesto, la decisione presa, le motivazioni e le conseguenze.
- Non confondere le alternative valutate con la soluzione effettivamente approvata.
- Le decisioni superate devono essere contrassegnate come sostituite, mantenendo la tracciabilità storica.

## 6. Documentazione tecnica

- Le istruzioni di setup devono essere verificabili e riproducibili.
- Indicare prerequisiti, versioni richieste e comandi effettivi.
- Non inserire credenziali, password, token o altri segreti.
- Utilizzare nomi di file, percorsi e comandi coerenti con il repository.
- Prima di documentare un comportamento tecnico, verificare che corrisponda all'implementazione corrente.

## Principio generale

La documentazione deve rappresentare lo stato reale e condiviso del progetto: niente informazioni inventate, duplicate o obsolete. Ogni modifica al prodotto deve mantenere allineata la documentazione.
