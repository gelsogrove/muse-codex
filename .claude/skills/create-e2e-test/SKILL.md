---
name: create-e2e-test
description: Scrive un test end-to-end con Playwright per un flusso utente. Usala quando una modifica tocca l'interfaccia o un flusso utente, o quando l'utente chiede un test e2e.
---

# Creare un test end-to-end

Segui questi passi in ordine. Le regole complete sono in `.claude/rules/e2e-testing.md`.

## 1. Scegli il flusso

- Leggi i criteri di accettazione del task: il test prova un flusso intero dell'utente.
- I dettagli di un componente o di un endpoint spettano ai test unitari, non a questo.

## 2. Cerca prima di creare

- Leggi i file in `e2e/`. Se un test copre già il flusso, estendilo invece di duplicarlo.

## 3. Scrivi il test

- File `e2e/<flusso>.spec.ts`: il caso corretto e il principale caso d'errore.
- Seleziona gli elementi per ruolo, etichetta o testo. Nessuna pausa fissa.
- Solo dati fittizi. Ogni test parte da uno stato noto e si esegue anche da solo.
- Il database parte vuoto a ogni lancio: crea i dati del test con una fixture in `e2e/fixtures.ts`, come `admin` per l'amministratore. Gli spec che usano una password spengono la trace, che la conserverebbe: `test.use({ trace: 'off' })`.
- Gli spec dell'area amministrativa si chiamano `admin-<flusso>.spec.ts`: girano solo su desktop.

## 4. Prepara l'ambiente

- Servono Docker acceso e il browser di Playwright (`npx playwright install chromium`).
- `npm run test:e2e` ricostruisce e avvia da solo un ambiente separato da quello di sviluppo, e alla fine lo ferma. Non usare `npx playwright test` da solo: non svuota il database.

## 5. Esegui

- Lancia `npm run test:e2e`: il test gira su desktop e su mobile. Fanno eccezione gli spec `admin-*`, solo su desktop, e `narrow-screen.spec.ts`, solo su mobile: le eccezioni sono in `playwright.config.ts`.
- Se fallisce, cerca la causa nella trace. Non rilanciarlo finché passa e non indebolirlo per farlo passare.
- Riporta il risultato vero. Se l'ambiente non parte, è un problema da segnalare, mai un successo.
