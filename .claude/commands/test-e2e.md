---
description: Esegue i test end-to-end Playwright e riporta l'esito reale
---

Esegui `npm run test:e2e` dalla radice del progetto.

Riporta l'esito reale: quanti test passano e quanti falliscono. Per ogni fallimento indica lo spec e il passo in cui si è fermato, e se è disponibile la trace di Playwright, usala per trovare la causa. Se lo script non esiste, segnalalo come errore. Non rilanciare un test finché passa: un test intermittente va analizzato.
