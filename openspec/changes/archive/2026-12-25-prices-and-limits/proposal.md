## Why

Prezzi e limiti oggi sono scritti nel codice: per cambiare un biglietto servirebbe uno sviluppatore. La prenotazione (`TASK-EPIC02-TASK03`) li userà per il totale, per la dimensione dei gruppi e per gli slot prenotabili. Questo task (`TASK-EPIC03-TASK05`) li salva e li fa cambiare all'amministratore.

## What Changes

- L'amministratore legge e cambia i prezzi dei quattro biglietti e la quota guida, il minimo e il massimo di partecipanti per gruppo e il limite di visite contemporanee, che può anche non esserci.
- Finché nessuno li cambia valgono i valori del glossario: 7, 5, 4 e 3 euro, 5 euro di quota guida, gruppi da 4 a 16, nessun limite di visite contemporanee.
- Il server rifiuta un prezzo negativo, un limite che non è un numero intero da 1 in su e un minimo più alto del massimo.
- L'area amministrativa ha una terza schermata, «Prezzi e limiti», con la sua voce nel menu.

**Restano fuori**, perché le prenotazioni non esistono: l'uso dei valori salvati nel totale, nel controllo del gruppo e negli slot prenotabili. La proposta è spostarli in `TASK-EPIC02-TASK03`, come per calendario e guide (design, decisione 1).

## Capabilities

### New Capabilities

- `prices-and-limits`: lettura, controllo e modifica di prezzi e limiti, con la schermata «Prezzi e limiti».

### Modified Capabilities

- `admin-access`: il menu ha una voce in più.

## Impact

- **Codice:** `backend/src/`, `backend/migrations/`, `frontend/src/` ed `e2e/`, in una sola pull request.
- **API nuove:** `GET` e `PUT /admin/prices-and-limits`. Quelle esistenti non cambiano.
- **Database:** una tabella nuova.
- **Dipendenze:** nessuna.
- **Test esistenti:** la preparazione di cinque file di test del server e un valore atteso in `AdminLayout.test.tsx` (domanda 4 del design). Nessun test end-to-end.
- **Requisiti:** `docs/prd/requisiti.md:32` da precisare con le risposte alle domande 2, 3 e 5 del design.
