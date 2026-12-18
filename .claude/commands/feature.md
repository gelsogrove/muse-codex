---
description: Prepara una funzionalità leggendo il ticket Jira o il testo, e il PRD, prima di scrivere codice
argument-hint: chiave Jira (es. SMW-123) oppure descrizione in testo libero
---

Prima di scrivere codice per: $ARGUMENTS

1. Se l'argomento è una chiave Jira (per esempio `SMW-123`), leggi il ticket con lo strumento Atlassian: titolo, descrizione e criteri di accettazione. Se il server Atlassian non risponde o non è autorizzato, dillo e chiedi all'utente di incollare il testo del ticket.
2. Se l'argomento è testo libero, usalo così com'è.
3. Leggi `docs/prd/utenti.md`, `docs/prd/flussi.md`, `docs/prd/modello.md` e `docs/prd/requisiti.md`.
4. Individua le regole, i termini e i flussi che la funzionalità tocca.
5. Segnala le parti non chiare, sia nel ticket sia nel PRD, senza inventarle: chiedile all'utente.
6. Proponi un piano: file da creare o modificare, test da scrivere, agenti da lanciare alla fine.

Non scrivere codice finché l'utente non approva il piano.
