---
description: Esegue build e test in ordine e riporta l'esito reale
---

Esegui in ordine questi comandi dalla radice del progetto, senza saltarne nessuno:

1. `npm run build`
2. `npm run test:unit`
3. `npm run test:e2e`
4. `npm run lint`

Per ogni comando riporta l'esito reale: passato o fallito, con gli errori. Non dichiarare nulla come passato se il comando non è stato eseguito o fallisce. Se uno script non esiste, segnalalo come errore, non come successo.

Chiudi con una riga: il lavoro è finito solo se tutti e quattro passano.
