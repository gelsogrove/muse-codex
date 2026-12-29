---
description: Prepara una pull request con il template del repository, dopo la conferma dell'utente
---

Prepara una pull request con le modifiche del branch corrente.

1. Se il branch corrente è `main`, fermati e chiedi.
2. Se ci sono modifiche non committate che fanno parte della pull request, chiedi se includerle.
3. Compila il template in `.github/PULL_REQUEST_TEMPLATE.md`: ogni sezione pertinente, senza lasciare caselle o campi vuoti senza motivo. Copia i criteri di accettazione dal task. In «Tipo di modifica» tieni solo le opzioni che valgono, già spuntate, e cancella le altre. Termina il testo con la riga di attribuzione di Claude.
4. Quando il lavoro viene da un task in `docs/jira/`, il titolo è `<TASK-ID>: <titolo del task>`, per esempio `TASK-EPIC01-TASK01: Scheletro end-to-end (hello world)`.
5. In ogni caso mostra la bozza di titolo e testo e aspetta una conferma esplicita, che vale sia per il push sia per la pull request.
6. Solo dopo la conferma: scrivi il testo approvato in un file temporaneo con lo strumento Write, non da Bash (se il testo nomina il file dei segreti, l'hook blocca anche il comando che lo scrive), lancia `git push -u origin <branch>`, poi `gh pr create --base main --head <branch>` con il titolo approvato e `--body-file <file>`: senza `--head` l'hook la blocca. Se l'hook di Git pre-push blocca il push, segnalalo. Non usare mai `--no-verify`.

Fermati alla pull request aperta: il merge lo fa sempre l'utente. Non unirla e non attivare l'auto-merge, nemmeno se i controlli sono verdi.
