---
description: Lancia i test end-to-end di Playwright e riporta il risultato vero
---

Lancia `npm run test:e2e` dalla radice del progetto.

Riporta il risultato vero: quanti test passano e quanti falliscono. Per ogni fallimento indica lo spec e il passo in cui si è fermato e usa la trace di Playwright, se c'è, per trovare la causa. Se lo script non esiste, segnalalo come errore. Non rilanciare un test finché passa: un test intermittente va analizzato.
