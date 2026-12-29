---
description: Crea un commit con un messaggio nel formato del progetto, dopo la conferma dell'utente
---

Crea un commit delle modifiche richieste, seguendo il formato della skill `commit-message`.

1. Se il branch corrente è `main`, fermati e chiedi.
2. Mostra `git status` e `git diff --staged` (o `git diff` se nulla è in stage, cioè già aggiunto con `git add`).
3. Se nulla è in stage, proponi quali file aggiungere. Non aggiungere mai file sensibili come `.env`.
4. Proponi il messaggio di commit e aspetta la conferma.
5. Solo dopo la conferma crea il commit. Termina il messaggio con la riga di attribuzione Co-Authored-By di Claude. Scrivi il messaggio in un file temporaneo con lo strumento Write, non da Bash, e usa `git commit -F <file>`: un hook blocca i comandi il cui testo nomina il file dei segreti, anche quello che scriverebbe il file.

Non fare push: si fa solo se lo chiede l'utente.

Modifiche da includere, se indicate: $ARGUMENTS
