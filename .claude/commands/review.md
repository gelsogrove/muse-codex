---
description: Rivede le modifiche correnti con code-reviewer e security-reviewer
---

Lancia due revisioni sulle modifiche correnti:

1. Usa l'agente `code-reviewer` sulle modifiche di `git diff` e `git diff --staged`.
2. Usa l'agente `security-reviewer` sulle stesse modifiche.

Riporta i due verdetti, "passa" o "non passa", con i problemi trovati ordinati per gravità. Se non ci sono modifiche, dillo e non avviare nessun agente.

Area da guardare, se indicata: $ARGUMENTS
