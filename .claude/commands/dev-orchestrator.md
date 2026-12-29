---
description: Porta un task di Jira da main alla pull request (analisi, TDD, review), con i punti di controllo umani
argument-hint: ID del task in docs/jira/ oppure una descrizione libera
---

Porta a termine questo task: $ARGUMENTS

Esegui i passi in ordine. Dopo ognuno dichiara lo stato: `FATTO`, `BLOCCATO` (con il motivo) o `ASPETTO TE`. Non iniziare un passo finché il precedente è bloccato.

0. **Main.** Se ci sono modifiche in sospeso, fermati e chiedi. Poi lancia `git checkout main` e `git pull --ff-only origin main`.

1. **Task di Jira e branch.** Se dopo il comando c'è l'ID di un task, apri quel file in `docs/jira/`. Se invece c'è una frase, quella frase è il task. Se il task è già `Fatto`, fermati e chiedi, prima di creare il branch. Crea il branch `feature/<TASK-ID>-<nome-breve>` (solo `feature/<nome-breve>` se non c'è un ID). Se c'è un ID, porta lo stato del task a `In corso`, nel suo file e in `docs/jira/README.md`.

2. **Analisi con OpenSpec.**
   - Chiedimi: «Vuoi usare OpenSpec per questo task?» e aspetta la risposta.
   - Affida il lavoro all'agente `analyst` (modello più forte): passagli il task e la mia risposta.
   - Sì: crea la modifica OpenSpec (proposal, design, specs, tasks). No: restituisce un piano e non scrive file.
   - Mostrami le sue domande aperte e le ipotesi. **Fermati finché non approvo.** Se non approvo, chiedimi cosa cambiare e ripassa il lavoro ad `analyst`.

3. **Sviluppo.** Affida il lavoro all'agente `developer` (modello più leggero): passagli la modifica o il piano approvato. Usa il TDD per la logica di business e riporta il risultato vero di test e lint. Se si ferma su una domanda, chiedi a me.

4. **Verifica.** Lancia `/verify`.
   - Qualcosa fallisce: torna al passo 3.
   - Manca uno script o uno strumento: segna il passo `BLOCCATO` e dimmelo. Non insistere in ciclo.
   - Una modifica all'interfaccia o a un flusso utente richiede un test end-to-end di quel flusso, che deve passare.

5. **Code review.** Lancia `/review`: avvia `code-reviewer` e `security-reviewer`. Passa loro il task e la proposta o il piano approvato, non solo i file cambiati. Se un verdetto è negativo, passa all'agente `developer` i problemi trovati nel codice di questo task: li corregge lui. Poi rilancia `/verify` e di nuovo `/review`: si va avanti solo con due verdetti «passa». Se dopo due giri di correzioni un verdetto è ancora «non passa», fermati e chiedimi.

6. **Human in the loop.** **Fermati, chiedimi di provare il lavoro e domandami: «Funziona?»** Aspetta la mia risposta: non andare avanti senza un mio sì. Se rispondo no, chiedimi cosa non va e torna al passo 3.

7. **Criteri di accettazione.** Fai una tabella con ogni criterio di accettazione del task e ogni voce della Definition of done di `CLAUDE.md`: stato (soddisfatto, parziale, mancante) e prova. Niente è soddisfatto senza prova: la copertura viene da `npm run test:coverage`, e una modifica alla struttura del database senza la sua migrazione è `mancante`. Se restano lacune, chiedimi come procedere.

8. **Documentazione.** Se c'è un ID, porta lo stato del task a `Fatto`, nel suo file e in `docs/jira/README.md`: varrà quando la pull request sarà unita. Usa la skill `update-docs` se è cambiato un comportamento o l'installazione: senza OpenSpec aggiorna anche `openspec/specs/`, che descrive ciò che è realizzato. Se hai usato OpenSpec e tutti i suoi task sono completi, lancia anche `/opsx:archive`: le specifiche le aggiorna lui.

9. **Commit.** Lancia `/commit`.

10. **Pull request.** Lancia `/create-pr`. **Non fare mai push senza la mia conferma.** Il merge lo faccio sempre io: non unire la pull request e non attivare l'auto-merge.
