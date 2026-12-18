---
description: Crea un commit con il messaggio nel formato del progetto, previa conferma
---

Crea un commit delle modifiche indicate, seguendo il formato della skill `commit-message`.

1. Mostra `git status` e `git diff --staged` (o `git diff` se nulla è in stage).
2. Se nulla è in stage, proponi quali file aggiungere, senza aggiungere file sensibili come `.env`.
3. Proponi il messaggio di commit e aspetta la conferma.
4. Solo dopo la conferma: crea il commit. Termina il messaggio con la riga di attribuzione Co-Authored-By di Claude.

Non fare push: il push si fa solo se lo chiede l'utente.

Modifiche da includere, se indicate: $ARGUMENTS
