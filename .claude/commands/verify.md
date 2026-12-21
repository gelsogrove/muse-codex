---
description: Lancia in ordine build, lint e tutti i test e riporta il risultato vero
---

Lancia questi comandi dalla radice del progetto, in ordine, senza saltarne nessuno:

1. `npm run build`
2. `npm run lint`
3. `npm run test:unit`
4. `docker compose up --build -d --wait`, poi `npm run test:e2e`. Playwright riusa i container già accesi: senza ricostruirli proverebbe codice vecchio. Se i container non partono, il passo è fallito: non lanciare i test.
5. `npm run test:coverage`: fallisce quando la copertura di backend o frontend è sotto l'80%. Riporta le due percentuali.

Per ognuno riporta il risultato vero: passato o fallito, con gli errori. Non dare mai per passato un comando che non è stato eseguito o che è fallito. Uno script mancante è un errore, non un successo.

«No tests found» vale come fallimento. Di' chiaramente che significa che non è ancora stato scritto nessun test di quel tipo, così non si confonde con un test rotto.

Chiudi con una riga: il lavoro è finito solo se passano tutti e cinque.
