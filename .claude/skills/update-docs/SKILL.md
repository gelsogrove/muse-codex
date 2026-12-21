---
name: update-docs
description: Aggiorna docs/ e README.md in base alle modifiche in corso. Usala quando una modifica cambia un comportamento o il modo di installare l'applicazione, o quando l'utente chiede di aggiornare la documentazione.
---

# Aggiornare la documentazione

Leggi le modifiche in corso (`git status --short`, `git diff`, `git diff --staged`), poi controlla i documenti che descrivono ciò che è cambiato: `docs/prd/` e `README.md` (che contiene anche le istruzioni di avvio). Le regole sono in `.claude/rules/docs.md`.

Aggiorna solo i documenti che la modifica rende sbagliati. Non duplicare informazioni già presenti in un altro file e non documentare funzionalità non ancora realizzate.

Alla fine elenca i file che hai modificato e dichiara quali non avevano bisogno di modifiche.
