---
description: Prepara una pull request con il template del repository, dopo la tua conferma
---

Prepara una pull request con le modifiche del branch corrente.

1. Se il branch corrente è `main`, fermati e chiedi.
2. Se ci sono modifiche non committate che fanno parte della PR, chiedi se includerle.
3. Compila il template in `.github/PULL_REQUEST_TEMPLATE.md`: ogni sezione pertinente, senza lasciare caselle o campi vuoti senza motivo. Copia i criteri di accettazione dal task. In «Tipo di modifica» tieni solo le opzioni che valgono, già spuntate, e cancella le altre.
4. Quando il lavoro viene da un task in `docs/jira/`, il titolo è `<TASK-ID>: <titolo del task>`, per esempio `TASK-EPIC01-TASK01: Scheletro end-to-end (hello world)`.
   Mostra la bozza di titolo e testo e aspetta una conferma esplicita. La conferma vale sia per il push sia per la PR.
5. Solo dopo la conferma: `git push -u origin <branch>`, poi `gh pr create --base main --head <branch>` con il testo approvato: senza `--head` l'hook la blocca. Se l'hook pre-push blocca il push, segnalalo. Non usare mai `--no-verify`.

Termina il testo della PR con la riga di attribuzione di Claude.

Fermati alla pull request aperta: il merge lo fa sempre l'utente. Non unirla e non attivare l'auto-merge, nemmeno se i controlli sono verdi.
