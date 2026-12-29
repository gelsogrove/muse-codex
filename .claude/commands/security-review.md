---
description: Rivede le modifiche in corso con security-reviewer
---

L'agente controlla le modifiche secondo la OWASP Top 10:2025, l'elenco dei dieci rischi più comuni delle applicazioni web.

1. Costruisci l'elenco dei file cambiati come nel passo 1 di `/review`. Se non ci sono modifiche, dillo e non avviare l'agente.
2. Avvia l'agente `security-reviewer` su quei file, passandogli l'elenco.
3. Se il verdetto è «non passa», lancia `git config "branch.$(git branch --show-current).reviewed" false`, così la pull request resta bloccata.

Riporta il verdetto, «passa» o «non passa», con i problemi ordinati per gravità: file, riga, come si può sfruttare e come si corregge.

Area su cui concentrarsi, se indicata: $ARGUMENTS
