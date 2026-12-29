---
name: create-e2e-test
description: Scrive un test end-to-end con Playwright per un flusso di visitatori, amministratore o operatore. Usala quando una modifica tocca l'interfaccia o un flusso di chi usa l'applicazione, o quando l'utente chiede un test end-to-end.
---

# Creare un test end-to-end

Segui questi passi in ordine. Le regole complete sono in `.claude/rules/e2e-testing.md`.

## 1. Scegli il flusso

- Leggi i criteri di accettazione del task: il test prova un flusso intero di un visitatore, di un amministratore o di un operatore.
- I dettagli di un componente o di un endpoint spettano ai test unitari, non a questo.

## 2. Cerca prima di creare

- Leggi i file in `e2e/`. Se un test copre già il flusso, aggiungi lì i casi nuovi; se devi cambiare o togliere ciò che un test esistente verifica, serve l'autorizzazione dell'utente (`.claude/rules/e2e-testing.md`).

## 3. Scrivi il test

- File `e2e/<flusso>.spec.ts`: il caso corretto e il principale caso d'errore.
- Per selettori, attese, stato noto e trace segui `.claude/rules/e2e-testing.md`.
- Solo dati fittizi.
- Crea i dati del test con una fixture in `e2e/fixtures.ts`, come `admin` per l'amministratore.
- Se il file usa una password, spegni la trace: `test.use({ trace: 'off' })`.
- I file di test dell'area amministrativa si chiamano `admin-<flusso>.spec.ts`: girano solo su desktop.

## 4. Prepara l'ambiente

- Servono Docker acceso e il browser di Playwright (`npx playwright install chromium`).
- Un solo lancio alla volta: vedi `.claude/rules/e2e-testing.md`, sezione «Esecuzione e diagnosi».
- `npm run test:e2e` ricostruisce e avvia da solo un ambiente separato da quello di sviluppo, e alla fine lo ferma. Non usare `npx playwright test` da solo: non svuota il database.

## 5. Esegui

- Lancia `npm run test:e2e`: il test gira su desktop e su mobile. Fanno eccezione i file `admin-*`, solo su desktop, e `narrow-screen.spec.ts`, solo su mobile: le eccezioni sono in `playwright.config.ts`.
- Se fallisce, segui `.claude/rules/e2e-testing.md`, sezioni «Esecuzione e diagnosi» e «Quando un test fallisce».
- Riporta il risultato vero. Se l'ambiente non parte, è un problema da segnalare, mai un successo.
