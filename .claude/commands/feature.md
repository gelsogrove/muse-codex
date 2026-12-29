---
description: Pianifica una funzionalità da un task in docs/jira/ o da testo libero, tenendo conto del PRD, prima di scrivere codice
argument-hint: ID del task in docs/jira/ oppure una descrizione libera
---

Prima di scrivere codice per: $ARGUMENTS

Questo comando fa solo il piano, senza branch né codice: per il lavoro completo c'è `/dev-orchestrator`.

1. Se l'argomento è l'ID di un task, cercalo in `docs/jira/` e leggi descrizione, sotto-task e criteri di accettazione. Se il file non c'è e lo strumento Atlassian è collegato, leggi il task da lì; altrimenti dillo e chiedi all'utente di incollarlo. Se il task è già `Fatto`, dillo e chiedi cosa serve.
2. Se l'argomento è un testo libero, usalo così com'è.
3. Leggi `docs/prd/ruoli.md`, `docs/prd/flussi.md`, `docs/prd/glossario.md`, `docs/prd/requisiti.md`, `docs/prd/obiettivi.md` (cosa resta fuori) e le «Cose ancora da analizzare» in `docs/prd/prd.md`. Leggi anche le specifiche in `openspec/specs/` che la funzionalità tocca: descrivono ciò che è già costruito, e se contraddicono i requisiti va segnalato.
4. Individua le regole, i termini e i flussi che la funzionalità tocca.
5. Segnala ciò che non è chiaro, nel task o nel PRD, senza inventarlo: chiedi all'utente.
6. Proponi un piano: file da creare o modificare, test da scrivere, agenti da avviare alla fine.

Non scrivere codice finché l'utente non approva il piano.
