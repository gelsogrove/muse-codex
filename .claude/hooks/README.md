# Hook di Claude Code

Gli hook sono comandi che Claude Code lancia da solo in momenti precisi del lavoro di Claude. Si configurano in `.claude/settings.json`, nella sezione `hooks`.

## guard-sensitive.sh

### Cosa fa

Blocca le modifiche di Claude ai file `.env`. Si attiva prima di ogni uso degli strumenti Edit e Write.

File bloccati:

- `.env`;
- le varianti come `.env.local`, `.env.production`, `.env.development`.

Il file `.env.example` non è bloccato: contiene solo segnaposto.

### Quando si attiva

Solo quando Claude usa Edit o Write. Non parte al salvataggio nell'editor, e non parte quando Claude modifica un file con un comando Bash.

### Come reagisce

- Se il file è un `.env` sensibile, la modifica viene bloccata e Claude riceve il messaggio "Modifica bloccata a file sensibile".
- Se `jq` non è installato, il percorso è vuoto o il JSON non è leggibile, la modifica viene bloccata per sicurezza.

### Flusso

```mermaid
flowchart TD
    A[Claude vuole usare Edit o Write] --> B{jq installato<br/>e input leggibile?}
    B -- no --> X[Modifica bloccata<br/>per sicurezza]
    B -- sì --> C{Il file è un .env?}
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
- Non copre le modifiche fatte a mano nell'editor.
- Per proteggere altri file, si aggiunge il pattern nella lista `case` dello script.

### Come verificare

Riavvia la sessione di Claude Code e chiedi a Claude di modificare `.env.local`. La modifica deve essere bloccata con il messaggio di errore.

### Come disattivare

Rimuovi la sezione `hooks` da `.claude/settings.json`. La modifica la fai tu: il hook protegge anche il file dei permessi, quindi Claude non può farlo da solo.
