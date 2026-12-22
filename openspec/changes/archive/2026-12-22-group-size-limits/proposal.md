## Why

Un gruppo deve avere un numero di partecipanti tra il minimo e il massimo configurati, e solo l'amministratore può superarli, confermando in modo esplicito (`TASK-EPIC02-TASK01`). Oggi nel codice questa regola non c'è: serve prima delle prenotazioni, che la useranno in tre task diversi.

## What Changes

- Il dominio del backend ha una regola che controlla la dimensione di un gruppo rispetto a un minimo e a un massimo.
- I limiti iniziali sono 4 e 16.
- Un gruppo fuori dai limiti riceve il codice di errore `GROUP_SIZE_OUT_OF_LIMITS`.
- La conferma esplicita dell'amministratore annulla il rifiuto.
- I task che useranno la regola vengono aggiornati in `docs/jira/`.

La regola non è ancora collegata a una prenotazione: le prenotazioni non esistono.

## Capabilities

### New Capabilities

- `group-size-limits`: la regola che accetta o rifiuta un gruppo in base al numero di partecipanti.

### Modified Capabilities

Nessuna.

## Impact

- **Nuovi file:** `backend/src/domain/groupLimits.ts` e il suo test.
- **File modificati:** `docs/prd/requisiti.md`, `docs/jira/README.md`, `TASK-EPIC02-TASK01.md`, `TASK-EPIC02-TASK03.md`, `TASK-EPIC03-TASK04.md`, `TASK-EPIC03-TASK06.md` e la pagina generata del corso.
- **API, database, dipendenze:** nessuna modifica.
- **Fuori ambito:** prenotazione (`TASK-EPIC02-TASK03`), modifica (`TASK-EPIC03-TASK04`), limiti modificabili (`TASK-EPIC03-TASK05`), creazione da parte dell'amministratore (`TASK-EPIC03-TASK06`).
