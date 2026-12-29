---
description: Rivede le modifiche in corso con code-reviewer e security-reviewer
---

Rivedi le modifiche in corso.

1. Costruisci l'elenco dei file cambiati: `git status --short` (comprende i file nuovi, che `git diff` non mostra) e, se il branch ha dei commit, `git diff --name-only origin/main...HEAD`. Se non ci sono modifiche, dillo e non avviare nessun agente.
2. Avvia insieme, in parallelo, gli agenti `code-reviewer` e `security-reviewer` su quei file. Passa a tutti e due l'elenco e, quando lo conosci, cosa deve fare la modifica: il task e il piano approvato (o la modifica OpenSpec).
3. Aggiorna il segno (un valore salvato nella configurazione di Git) che l'hook `guard-pr.sh` controlla prima di aprire una pull request:
   - due verdetti «passa»: `git config "branch.$(git branch --show-current).reviewed" true`;
   - altrimenti: `git config "branch.$(git branch --show-current).reviewed" false`.

Riporta i due verdetti, «passa» o «non passa», con i problemi trovati ordinati per gravità.

Area su cui concentrarsi, se indicata: $ARGUMENTS
