---
description: Rivede le modifiche correnti con security-reviewer (OWASP Top 10:2025)
---

Usa l'agente `security-reviewer` sulle modifiche di `git diff` e `git diff --staged`.

Riporta il verdetto, "passa" o "non passa", con i problemi ordinati per gravità: file, riga, come si sfrutta e come si corregge. Se non ci sono modifiche, dillo e non avviare l'agente.

Area da guardare, se indicata: $ARGUMENTS
