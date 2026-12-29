---
description: Lancia in ordine build, lint e tutti i test e riporta il risultato vero
---

Lancia questi comandi dalla radice del progetto, in ordine, senza saltarne nessuno:

1. `npm run build`
2. `npm run lint`
3. `npm run test:hooks`: gli hook di Claude Code bloccano ancora ciò che devono bloccare.
4. `npm run test:unit`
5. `npm run test:e2e`: ricostruisce e avvia da solo un ambiente separato, sul codice attuale. Se i container non partono, il passo è fallito. Un solo lancio alla volta su questo computer: prima controlla con `docker ps` che l'ambiente `museo-codex-e2e` non sia già acceso.
6. `npm run test:coverage`: fallisce quando la copertura di backend o frontend è sotto l'80%. Riporta le due percentuali.

Per ognuno riporta il risultato vero: passato o fallito, con gli errori. Non dare mai per passato un comando che non è stato eseguito o che è fallito. Uno script mancante è un errore, non un successo.

«No tests found» vale come fallimento. Di' chiaramente che significa che non è ancora stato scritto nessun test di quel tipo, così non si confonde con un test rotto.

Chiudi con una riga che dice se tutti e sei i comandi sono passati. Se uno fallisce, il lavoro non è finito.
