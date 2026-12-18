---
description: Prepara una pull request con il template del repository, previa conferma
---

Prepara una pull request per le modifiche della branch corrente.

1. Verifica che non ci siano modifiche non committate che dovrebbero far parte della PR, e chiedi se includerle.
2. Compila il template in `.github/PULL_REQUEST_TEMPLATE.md`: ogni sezione pertinente, senza lasciare caselle o campi vuoti senza motivo. Gli acceptance criteria vanno copiati dal task.
3. Mostra la bozza del titolo e del corpo, e aspetta la conferma esplicita prima di creare la PR.
4. Solo dopo la conferma: crea la PR con `gh pr create`, usando il corpo approvato.

Non fare push né creare la PR senza la conferma. Termina il corpo della PR con la riga di attribuzione di Claude.
