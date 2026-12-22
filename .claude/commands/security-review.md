---
description: Rivede le modifiche in corso con security-reviewer (OWASP Top 10:2025)
---

1. Costruisci l'elenco dei file cambiati: `git status --short` (comprende i file nuovi, che `git diff` non mostra) e, se il branch ha dei commit, `git diff --name-only origin/main...HEAD`. Se non ci sono modifiche, dillo e non avviare l'agente.
2. Avvia l'agente `security-reviewer` su quei file, passandogli l'elenco.

Riporta il verdetto, «passa» o «non passa», con i problemi ordinati per gravità: file, riga, come si può sfruttare e come si corregge.

Area su cui concentrarsi, se indicata: $ARGUMENTS
