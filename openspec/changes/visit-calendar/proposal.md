## Why

Il sistema non sa ancora quando il museo è aperto. Guide, prenotazioni e ingresso (`TASK-EPIC03-TASK03`, `TASK-EPIC02-TASK03`, `TASK-EPIC03-TASK06`) lavorano tutti sugli slot, e gli slot dipendono da orari e chiusure. Questo task (`TASK-EPIC03-TASK02`) costruisce il calendario che gli altri useranno.

## What Changes

- Il backend calcola gli slot da 60 minuti di un giorno, partendo da periodi dell'anno, giorni festivi, chiusura settimanale, chiusure speciali e singoli giorni aperti o chiusi a mano.
- All'inizio valgono gli orari e le chiusure scritti nel PRD.
- L'amministratore legge e cambia periodi, orari, inizi delle visite e chiusure speciali. Il server rifiuta una configurazione che non sta in piedi, per esempio uno slot fuori orario.
- L'amministratore apre o chiude un singolo giorno.
- La schermata «Aperture e orari» dell'area amministrativa permette di fare tutto questo.

**Restano fuori**, perché le prenotazioni non esistono: il rifiuto di chiudere un giorno prenotato e di cambiare orari che lascerebbero fuori una prenotazione. La proposta è spostarli in `TASK-EPIC02-TASK03` (design, decisione 7).

Il lavoro si divide in due pull request: prima il server, poi la schermata, che aspetta la pagina `/admin` in costruzione.

## Capabilities

### New Capabilities

- `visit-calendar`: slot di un giorno, giorni chiusi e festivi, configurazione del calendario, apertura e chiusura di un singolo giorno, schermata «Aperture e orari».

### Modified Capabilities

Nessuna.

## Impact

- **Prima pull request:** `backend/src/`, `backend/migrations/` e i documenti del task. Nessun file di quelli toccati dalla pagina `/admin`.
- **Seconda pull request:** `frontend/src/` ed `e2e/`.
- **API nuove:** `GET` e `PUT /admin/calendar`, `GET /admin/calendar/days`, `PUT /admin/calendar/days/{day}`. Quelle esistenti non cambiano.
- **Database:** due tabelle nuove.
- **Dipendenze:** nessuna, se la schermata si fa senza shadcn/ui (domanda 7 del design).
- **Test esistenti:** cambia solo la preparazione in `app.test.ts`, `admin.test.ts` e `session.test.ts` (domanda 5 del design).
- **Requisiti:** `docs/prd/requisiti.md:25` precisato con la risposta alla domanda 1 del design.
