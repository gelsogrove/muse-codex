---
name: commit-message
description: Scrive il messaggio di commit nel formato del progetto. Usala quando l'utente chiede di fare un commit o di preparare il messaggio.
---

# Messaggio di commit

1. Leggi `git diff --staged`. Se è vuoto, leggi `git diff` e `git status --short` (i file nuovi non compaiono nel diff).
2. Prima riga: `tipo: riassunto`, in inglese, all'imperativo, al massimo 70 caratteri.
   Tipi ammessi: feat, fix, test, docs, refactor, chore.
3. Una riga vuota, poi da 1 a 3 righe sul perché della modifica (non su cosa è cambiato: lo mostra già il diff).
4. Non creare mai il commit prima che l'utente abbia confermato il messaggio.

Per creare il commit usa il comando `/commit`: la riga `Co-Authored-By` la mette lui.
