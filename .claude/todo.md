# Prossimi passi

Note di lavoro sul livello agentico. Quello che è ancora da fare, e quando.

## Skill

- **`create-endpoint`**: da scrivere dopo il primo endpoint reale. Prima la procedura sarebbe ipotetica.
- **`create-migration`**, **`create-page`**, **`create-form`**, **`create-data-view`**: da scrivere dopo il primo lavoro su quella parte.
- **`create-component`**: già scritta, da provare quando esiste la cartella `frontend/`.

## Hook

- Da decidere quando ci sarà codice: un hook che lancia il lint dopo ogni modifica in `frontend/`, e uno che blocca la lettura di `.env`.

## Permessi

- `.env.example` è ancora bloccato: la regola `Read(./.env.*)` in `.claude/settings.json` copre anche il file di esempio. Va rimossa, lasciando le tre regole specifiche per `.env.local`, `.env.production` e `.env.development`. Poi si crea `.env.example`.

## Infrastruttura

- Repository Git e script in `package.json` (`build`, `test:unit`, `test:e2e`, `lint`): da fare prima di usare i comandi che li richiedono.
- Server Atlassian: da collegare, per usare `/feature` con una chiave Jira.

## Cosa non posso fare ora

- **Modificare `.claude/settings.json`:** i permessi sono una protezione, e li cambi solo tu.
- **Creare `.env.example`:** la regola di permessi lo blocca. Va risolta prima, oppure lo crei tu.
- **Creare il repository Git e aggiungere gli script:** richiedono permessi di scrittura e comandi che al momento non posso eseguire.
- **Collegare Atlassian:** dipende dal server esterno e dalla tua autorizzazione in `/mcp`.
- **Scrivere `create-endpoint` e le altre skill:** servono i primi file di codice per non indovinare la procedura.
