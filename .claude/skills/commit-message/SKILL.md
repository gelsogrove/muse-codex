---
name: commit-message
description: Scrive il messaggio di commit nel formato del progetto. Usala quando l'utente chiede di committare o di preparare un messaggio di commit.
---

# Messaggio di commit

1. Leggi `git diff --staged` (se vuoto, `git diff`).
2. Prima riga: `tipo: riassunto` in inglese, imperativo, max 70 caratteri.
   Tipi ammessi: feat, fix, test, docs, refactor, chore.
3. Una riga vuota, poi 1-3 righe sul perché del cambiamento (non su cosa, il diff lo mostra già).
4. Non committare: proponi il messaggio e aspetta conferma.
