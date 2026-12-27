---
name: update-docs
description: Aggiorna docs/, openspec/specs/ e README.md in base alle modifiche in corso. Usala quando una modifica cambia un comportamento o il modo di installare l'applicazione, o quando l'utente chiede di aggiornare la documentazione.
---

# Aggiornare la documentazione

Leggi le modifiche in corso (`git status --short`, `git diff`, `git diff --staged`), poi controlla i documenti che descrivono ciò che è cambiato: `docs/prd/`, `openspec/specs/` e `README.md` (che contiene anche le istruzioni di avvio). Le regole sono in `.claude/rules/docs.md`.

`openspec/specs/` descrive ciò che è realizzato. Se per questo lavoro c'è una modifica OpenSpec aperta, non toccarle: le aggiorna `/opsx:archive`. Altrimenti aggiornale tu, nel formato di quelle che ci sono già, e poi lancia `openspec validate --specs --strict`.

L'hook `guard-pr.sh` blocca la pull request quando cambiano il codice dell'applicazione o le migrazioni e `openspec/specs/` no. Se hai controllato e nessuna specifica va toccata, perché il comportamento non cambia, dichiaralo: `git config "branch.$(git branch --show-current).specs" unchanged`. Se le specifiche andrebbero toccate ma non puoi farlo, per esempio perché la modifica OpenSpec non si può ancora archiviare, non dichiararlo: fermati e chiedi all'utente.

Aggiorna solo i documenti che la modifica rende sbagliati. Non duplicare informazioni già presenti in un altro file e non documentare funzionalità non ancora realizzate.

Alla fine elenca i file che hai modificato e dichiara quali non avevano bisogno di modifiche.
