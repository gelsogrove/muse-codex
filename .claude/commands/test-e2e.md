---
description: Lancia i test end-to-end di Playwright e riporta il risultato vero
---

Lancia `npm run test:e2e` dalla radice del progetto. Un solo lancio alla volta su questo computer: prima controlla con `docker ps` che l'ambiente `museo-codex-e2e` non sia già acceso.

Riporta il risultato vero: quanti test passano e quanti falliscono. Per ogni fallimento indica il file di test e il passo in cui si è fermato e usa la trace di Playwright (la registrazione di ciò che il browser ha fatto), se c'è, per trovare la causa. Se lo script non esiste, segnalalo come errore. Non rilanciare un test finché passa: un test intermittente va analizzato.
