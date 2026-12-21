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
- Il progetto non ha ancora un modo per riportare il database a uno stato noto: se il flusso salva dati, fermati e chiedi.

## 4. Prepara l'ambiente

- Servono Docker acceso e il browser di Playwright (`npx playwright install chromium`).
- Se i servizi sono già avviati, Playwright li riusa: dopo una modifica al codice ricostruiscili con `docker compose up --build -d`.

## 5. Esegui

- Lancia `npm run test:e2e`: il test gira su desktop e su mobile.
- Se fallisce, cerca la causa nella trace. Non rilanciarlo finché passa e non indebolirlo per farlo passare.
- Riporta il risultato vero. Se l'ambiente non parte, è un problema da segnalare, mai un successo.
