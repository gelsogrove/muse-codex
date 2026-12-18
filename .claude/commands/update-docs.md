---
description: Aggiorna docs/ e README.md in base alle modifiche correnti
---

Leggi le modifiche correnti con `git diff` e `git diff --staged`, poi controlla i documenti che descrivono quello che è cambiato: `docs/prd/`, `docs/decisioni/`, `docs/setup.md` e `README.md`. Le regole sono in `.claude/rules/docs.md`.

Aggiorna solo i documenti che la modifica rende sbagliati, senza duplicare informazioni già presenti in altri file e senza documentare funzionalità non ancora implementate. Se una decisione architetturale cambia, non modificare quella esistente: crea una nuova decisione che la sostituisce.

Alla fine elenca i file modificati e dichiara esplicitamente quelli che non hanno richiesto cambiamenti.
