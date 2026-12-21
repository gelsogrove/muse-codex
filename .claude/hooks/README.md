# Hook di Claude Code

Gli hook sono comandi che Claude Code lancia da solo in momenti precisi del lavoro di Claude. Si configurano in `.claude/settings.json`, nella sezione `hooks`.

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

- Non copre i comandi Bash: `echo x > .env` non viene fermato da questo hook. Per la lettura di `.env` ci sono le regole di permessi.
- Non protegge sé stesso: `.claude/settings.json` e lo script `guard-sensitive.sh` non sono nella lista, quindi Claude può modificarli con Edit e Write.
- Non copre le modifiche fatte a mano nell'editor.
- Per proteggere altri file, si aggiunge il pattern nella lista `case` dello script.

### Come verificare

Riavvia la sessione di Claude Code e chiedi a Claude di modificare `.env.local`. La modifica deve essere bloccata con il messaggio di errore.

### Come disattivare

Rimuovi la voce `PreToolUse` dalla sezione `hooks` di `.claude/settings.json`. Fallo tu: togliere un controllo è una decisione dell'utente, e l'hook non protegge quel file.
