---
description: Porta un task di Jira da main alla pull request (analisi, TDD, review), con i punti di controllo umani
argument-hint: ID del task in docs/jira/ oppure una descrizione libera
---

Porta a termine questo task: $ARGUMENTS

Esegui i passi in ordine. Dopo ognuno dichiara lo stato: `FATTO`, `BLOCCATO` (con il motivo) o `ASPETTO TE`. Inizia un passo solo quando il precedente è `FATTO`.

0. **Main.** Se ci sono modifiche in sospeso, fermati e chiedi. Poi lancia `git checkout main` e `git pull --ff-only origin main`.

1. **Task di Jira e branch.**
   - **File del task.** Se dopo il comando c'è l'ID di un task, apri quel file in `docs/jira/`. Se il file non c'è, fai come `/feature`: se lo strumento Atlassian è collegato leggi il task da lì, altrimenti chiedimi di incollarlo. Se invece c'è una frase, quella frase è il task. Se il task è già `Fatto`, fermati e chiedi, prima di creare il branch.
   - **Branch.** Crea il branch `feature/<TASK-ID>-<nome-breve>` (solo `feature/<nome-breve>` se non c'è un ID). Se il branch del task esiste già (succede quando il task è già stato cominciato), chiedimi conferma e poi usa quello, senza crearne un altro.
   - **Stato.** Se c'è un ID, porta lo stato del task a `In corso`, nel suo file e in `docs/jira/README.md`. Se il task non ha un file in `docs/jira/` (arriva da Atlassian o è una frase), lì non c'è uno stato da cambiare: dillo, e non creare il file.

2. **Analisi con OpenSpec.**
   - Chiedimi: «Vuoi usare OpenSpec per questo task?» e aspetta la risposta.
   - Affida il lavoro all'agente `analyst` (modello più forte): passagli il task e la mia risposta.
   - Se la risposta è sì, `analyst` crea la modifica OpenSpec (proposal, design, specs, tasks). Se è no, restituisce un piano e non scrive file.
   - Mostrami le sue domande aperte, le ipotesi e l'elenco dei test esistenti da cambiare o togliere (file, cosa verificano oggi, cosa verificheranno), oppure «nessuno». **Fermati finché non approvo.** Se non approvo, chiedimi cosa cambiare e ripassa il lavoro ad `analyst`.

3. **Sviluppo.** Affida il lavoro all'agente `developer` (modello più leggero): passagli la modifica o il piano approvato e l'elenco dei test esistenti da cambiare che ho approvato al passo 2 (oppure «nessuno»). Usa il TDD per la logica di business e riporta il risultato vero di test e lint. Se si ferma su una domanda, chiedi a me.

4. **Verifica.** Lancia `/verify`.
   - Qualcosa fallisce: torna al passo 3.
   - Manca uno script o uno strumento: segna il passo `BLOCCATO` e dimmelo. Non insistere in ciclo.
   - Una modifica all'interfaccia o a un flusso di chi usa l'applicazione richiede un test end-to-end di quel flusso, che deve passare.
   - Se dopo due giri di correzioni `/verify` fallisce ancora, fermati e chiedimi.

5. **Code review.** Lancia `/review`: avvia `code-reviewer` e `security-reviewer`. Passa loro il task e il piano approvato (o la modifica OpenSpec), non solo i file cambiati, e l'elenco dei test esistenti da cambiare che ho approvato al passo 2 (oppure «nessuno»). Se un verdetto è «non passa», passa all'agente `developer` i problemi trovati nel codice di questo task, di nuovo con quell'elenco: li corregge lui. Se il «non passa» dipende da una libreria e non dal codice del task, fermati subito e chiedimi. Poi rilancia `/verify` e di nuovo `/review`: si va avanti solo con due verdetti «passa». Se dopo due giri di correzioni un verdetto è ancora «non passa», fermati e chiedimi.

6. **Prova a mano.** **Fermati, chiedimi di provare il lavoro e domandami: «Funziona?»** L'ambiente si avvia come dice `README.md`, ricostruendolo (`docker compose up --build`), perché il codice è copiato nell'immagine. Aspetta la mia risposta: non andare avanti senza un mio sì. Se rispondo no, chiedimi cosa non va e torna al passo 3.

7. **Criteri di accettazione.** Fai una tabella con ogni criterio di accettazione del task e ogni voce della Definition of done di `CLAUDE.md`: stato (soddisfatto, parziale, mancante) e prova. Niente è soddisfatto senza prova: la copertura viene da `npm run test:coverage`, e una modifica alla struttura del database senza la sua migrazione è `mancante`. Le voci su documentazione, archiviazione e pull request si chiudono ai passi 8-10. Se restano lacune, chiedimi come procedere.

8. **Documentazione.**
   - **Stato del task.** Se c'è un ID, porta lo stato del task a `Fatto`, nel suo file e in `docs/jira/README.md`: varrà quando la pull request sarà unita. Se il task non ha un file in `docs/jira/`, lì non c'è uno stato da cambiare: dillo, e non creare il file.
   - **Documenti.** Usa la skill `update-docs` se è cambiato un comportamento o l'installazione.
   - **Specifiche.** Se per questo task non hai usato OpenSpec, aggiorna anche `openspec/specs/`, che descrive ciò che è realizzato. Se il codice è cambiato ma il comportamento no (refactoring), le specifiche non cambiano: segna il branch come dice la skill `update-docs` (`specs unchanged`), altrimenti l'hook blocca la pull request.
   - **Archiviazione.** Se hai usato OpenSpec e tutti i suoi task sono completi, lancia anche `/opsx:archive`: scegli «Sync now», poi lancia `openspec validate --specs --strict`.

9. **Commit.** Lancia `/commit`.

10. **Pull request.** Lancia `/create-pr`. **Non fare mai push senza la mia conferma.** Il merge lo faccio sempre io: non unire la pull request e non attivare l'auto-merge.
