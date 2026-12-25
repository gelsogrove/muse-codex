## Why

Il sistema non sa ancora chi può condurre una visita. La prenotazione (`TASK-EPIC02-TASK03`) assegna una guida che parla la lingua della visita ed è disponibile in quello slot: senza guide non c'è nessuno slot prenotabile. Questo task (`TASK-EPIC03-TASK03`) costruisce le guide che gli altri useranno.

## What Changes

- L'amministratore vede l'elenco delle guide, ne aggiunge una e ne modifica i dati: nome, cognome, telefono, email e lingue parlate.
- Per ogni guida imposta la disponibilità: una settimana che si ripete, con il giorno e l'ora di inizio, e i giorni di assenza, per esempio ferie o malattia.
- Disattiva una guida, e la può riattivare senza perdere i suoi dati.
- L'area amministrativa ha due schermate, quindi arriva il menu, con le sole voci che esistono: «Calendario» e «Guide». Chi lascia una schermata con modifiche non salvate riceve un avviso.

**Restano fuori**, perché le prenotazioni non esistono: l'assegnazione della guida, la riassegnazione delle prenotazioni future e il rifiuto della disattivazione. Sono i tre criteri di accettazione del task: la proposta è spostarli in `TASK-EPIC02-TASK03`, come per il calendario (design, decisione 1).

Il lavoro si divide in due pull request: prima il server, poi le schermate.

## Capabilities

### New Capabilities

- `guide-management`: elenco, dati, lingue, disponibilità, assenze e stato delle guide, con la schermata «Guide».

### Modified Capabilities

- `admin-access`: l'area amministrativa ha più schermate, un menu per spostarsi e un avviso per le modifiche non salvate. I requisiti che ci sono già non cambiano.

## Impact

- **Prima pull request:** `backend/src/`, `backend/migrations/` e i documenti del task.
- **Seconda pull request:** `frontend/src/` ed `e2e/`. Nella schermata del calendario cambia solo l'avviso per le modifiche non salvate.
- **API nuove:** `GET` e `POST /admin/guides`, `PUT /admin/guides/{id}`, `PUT /admin/guides/{id}/active`. Quelle esistenti non cambiano.
- **Database:** una tabella nuova.
- **Dipendenze:** nessuna.
- **Test esistenti:** cambia solo la preparazione di quattro file di test del server (domanda 8 del design). Nessuno nel frontend e nessuno end-to-end.
- **Requisiti:** `docs/prd/glossario.md:5` e `docs/prd/requisiti.md` da precisare con le risposte alle domande 1-7 del design.
