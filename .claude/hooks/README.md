# Hook di Claude Code

Gli hook sono comandi che Claude Code lancia da solo in momenti precisi del lavoro di Claude. Si configurano in `.claude/settings.json`, nella sezione `hooks`.

## guard-pr.sh

Blocca `gh pr create` finché `/review` non ha dato due verdetti «passa» sul branch indicato con `--head`. Il comando deve avere un solo `gh pr create` e un solo `--head`, altrimenti lo blocca: può girare in una cartella aperta su un altro branch. Se il testo della pull request li cita, mettilo in un file e usa `--body-file`. Si attiva prima di ogni comando Bash e lascia passare tutti gli altri.

Il segno è il valore `branch.<nome>.reviewed` nella configurazione locale di Git: lo scrive `/review`, vale in tutti i worktree e sparisce quando si elimina il branch.

Poi controlla le specifiche. Se rispetto a `origin/main` sono cambiati il codice dell'applicazione o le migrazioni (`backend/src`, `frontend/src`, `backend/migrations`) ma nessun file in `openspec/specs/`, blocca: è così che le specifiche erano rimaste indietro di sei task. Non contano i file di test, cioè quelli che si chiamano `*.test.*`. Passa quando le specifiche sono nel branch, oppure quando chi ha controllato dichiara che il comportamento non cambia, con `git config branch.<nome>.specs unchanged`: lo dice la skill `update-docs`. La regola sta in `needs-specs.sh`, così i test la provano senza un repository.

Limiti:

- I due segni valgono per il branch: se il codice cambia dopo la review, o dopo la dichiarazione sulle specifiche, l'hook non se ne accorge. E li scrive Claude stesso.
- Sulle specifiche guarda solo se un file è cambiato, non se dice il vero: per quello c'è `/check-alignment`.
- Confronta con `origin/main` com'è in locale. Se non è aggiornato, il confronto comprende anche il lavoro di altri: può bloccare senza motivo, oppure lasciar passare perché una specifica l'ha cambiata qualcun altro.
- Evita una dimenticanza, non un aggiramento: riconosce le forme comuni del comando, non tutte, e non copre le pull request aperte da GitHub o con altri strumenti.
- Può bloccare anche un testo che cita il comando, per esempio un messaggio di commit.
- Se `--head` manca ma ne compare uno altrove nel comando, con un branch già rivisto, il comando passa.

## guard-env.sh

Blocca ogni comando Bash che nomina un file `.env`, per esempio `cat .env`, `grep CHIAVE .env.local` o `cp .env.example .env`. I permessi coprono lo strumento Read e pochi comandi, come `cat`, ma non sono un confine sicuro: la stessa lettura scritta in un altro modo passa. Vale anche per i nomi che finiscono allo stesso modo, come `prod.env`, e scritti in maiuscolo. Si attiva prima di ogni comando Bash e lascia passare `.env.example`, che contiene solo segnaposto, e le variabili di un programma, `process.env` e `import.meta.env`.

Blocca anche la forma più comune della ricerca che legge quei file senza nominarli: un `grep -r` con la radice del progetto scritta come `.` o `./`, per esempio `grep -r chiave .`. Si cerca in una cartella precisa.

Limiti:

- Guarda solo il testo del comando. Non ferma un nome scritto con un carattere jolly (`.e*`), spezzato con le virgolette o andando a capo, o costruito con una variabile, né un file chiamato proprio `process.env` o `process.env.local`.
- Del `grep -r` dalla radice ferma solo quella forma. Passa quando la cartella manca, quando la radice è scritta in un altro modo (`$PWD`, il percorso intero, `..`), quando `-r` viene dopo la cartella e quando il testo cercato contiene `|`, `;` o `&`.
- Non ferma le altre ricerche su tutto il progetto, per esempio con `find`, né i comandi che stampano i valori senza nominare il file, come `docker compose config`.
- Non copre uno script che legge il file al suo interno.
- Non considera segreti i nomi come `.envrc` o `.env_backup`.
- Sbaglia dal lato prudente con `process.env` preceduto da un punto, come in `globalThis.process.env`: lo blocca.
- Può bloccare anche un testo che cita il file, per esempio un messaggio di commit: in quel caso mettilo in un file e usa `git commit -F`.

## Come provare gli hook

`npm run test:hooks` passa a `guard-env.sh`, a `guard-sensitive.sh` e a `needs-specs.sh` gli stessi dati che riceverebbero al lavoro, e controlla che blocchino e lascino passare ciò che devono. Lo lanciano `/verify` e la CI. Di `guard-pr.sh` resta fuori la parte che legge il comando e i segni del branch: dipende dalla configurazione di Git.

## guard-sensitive.sh

### Cosa fa

Blocca le modifiche di Claude ai file `.env` e a `CLAUDE.md`. Si attiva prima di ogni uso degli strumenti Edit e Write.

File bloccati:

- `.env`;
- le varianti come `.env.local`, `.env.production`, `.env.development`;
- `CLAUDE.md`, nella radice e nelle sottocartelle: le istruzioni del progetto le modifica solo l'utente. Claude può proporre il testo in chat.

Il file `.env.example` non è bloccato: contiene solo segnaposto.

### Quando si attiva

Solo quando Claude usa Edit o Write. Non parte al salvataggio nell'editor, e non parte quando Claude modifica un file con un comando Bash.

### Come reagisce

- Se il file è un `.env` sensibile o un `CLAUDE.md`, la modifica viene bloccata e Claude riceve un messaggio che inizia con "Modifica bloccata" e spiega il motivo.
- Se `jq` non è installato, il percorso è vuoto o il JSON non è leggibile, la modifica viene bloccata per sicurezza.

### Flusso

```mermaid
flowchart TD
    A[Claude vuole usare Edit o Write] --> B{jq installato<br/>e input leggibile?}
    B -- no --> X[Modifica bloccata<br/>per sicurezza]
    B -- sì --> C{Il file è un .env<br/>o CLAUDE.md?}
    C -- sì --> D{È .env.example?}
    D -- sì --> OK[Modifica consentita]
    D -- no --> X
    C -- no --> OK
```

### Configurazione

In `.claude/settings.json`:

```json
"hooks": {
  "PreToolUse": [
    {
      "matcher": "Edit|Write",
      "hooks": [
        {
          "type": "command",
          "command": "sh \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-sensitive.sh\""
        }
      ]
    }
  ]
}
```

Requisiti: `jq` installato (`brew install jq`).

### Limiti

- Non copre i comandi Bash: quelli che nominano un file `.env` li ferma `guard-env.sh`, gli altri no. `echo x > CLAUDE.md` passa.
- Non protegge sé stesso: `.claude/settings.json` e gli script degli hook non sono nella lista, quindi Claude può modificarli con Edit e Write.
- Non copre le modifiche fatte a mano nell'editor.
- Per proteggere altri file, si aggiunge il pattern nella lista `case` dello script.

### Come verificare

Chiedi a Claude di modificare `.env.local`: la modifica deve essere bloccata con il messaggio di errore. Non serve riavviare la sessione: una modifica a `.claude/settings.json` vale dopo pochi secondi.

### Come disattivare

In `.claude/settings.json`, sotto `PreToolUse`, rimuovi solo la voce con `matcher` `Edit|Write`: l'altra è di `guard-pr.sh` e `guard-env.sh`. Fallo tu: togliere un controllo è una decisione dell'utente, e l'hook non protegge quel file.
