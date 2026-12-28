---
paths:
  - "e2e/**/*.spec.ts"
---

# Test end-to-end (Playwright)

Questa regola si applica agli spec dentro `e2e/`.  
I test unitari seguono le regole definite in `unit-testing.md`.

## 1. Cosa testare

- Verificare i principali flussi utente end-to-end, dall'inizio alla fine.
- Ogni test deve rappresentare un flusso significativo, ad esempio prenotare una visita e ricevere la conferma.
- Non verificare ogni dettaglio dell'interfaccia: quello è compito dei test unitari e dei test dei componenti.
- Testare anche gli scenari negativi più importanti, come disponibilità esaurita o prenotazione non valida.

## 2. Selezione degli elementi

- Preferire selettori accessibili: `getByRole()`, `getByLabel()`, `getByText()`.
- Utilizzare `data-testid` solo quando non esiste un selettore accessibile e stabile.
- Non utilizzare selettori basati su classi CSS o sulla struttura interna del DOM.
- Preferire nomi e ruoli che riflettano il comportamento percepito dall'utente.

## 3. Affidabilità e isolamento

- Ogni test deve partire da uno stato noto e poter essere eseguito autonomamente.
- I test non devono dipendere dall'ordine di esecuzione.
- I test devono poter essere eseguiti in parallelo senza interferenze sui dati.
- Utilizzare fixtures Playwright per condividere setup e risorse comuni.
- Evitare stato globale condiviso tra test.
- Non utilizzare `waitForTimeout()` o pause fisse.
- Preferire attese automatiche e condizioni verificabili con le web-first assertions di Playwright.

## 4. Organizzazione del codice

- Evitare duplicazioni di codice nei test.
- Utilizzare funzioni helper o Page Objects quando migliorano realmente la manutenibilità.
- Non introdurre astrazioni inutili per test semplici.
- Mantenere ogni test leggibile e focalizzato su un singolo scenario.
- Utilizzare nomi descrittivi per test e fixture.

## 5. Dati di test

- `npm run test:e2e` avvia un ambiente separato (`e2e/environment.ts`), con un database vuoto ricreato a ogni lancio: i dati di sviluppo non si toccano. Ogni test crea i dati che gli servono con le fixture di `e2e/fixtures.ts`.
- Lo stato noto da cui parte la suite è il database vuoto: niente dati seed.
- Nessun dato reale di visitatori, nemmeno durante le prove.
- Le credenziali devono arrivare da variabili d'ambiente o da un sistema sicuro di gestione dei segreti.
- Non inserire password, token o dati sensibili direttamente negli spec.
- Utilizzare dati indipendenti per evitare collisioni tra test paralleli.
- Non dipendere da servizi esterni non controllati: utilizzare mock o risposte simulate quando necessario.

## 6. Assertions

- Preferire le web-first assertions di Playwright, ad esempio `toBeVisible()`, `toHaveText()` e `toBeEnabled()`.
- Verificare il risultato osservabile dall'utente, non dettagli interni dell'implementazione.
- Evitare assertions premature prima che l'interfaccia abbia raggiunto lo stato atteso.
- Ogni test deve verificare chiaramente il proprio risultato finale.

## 7. Esecuzione e diagnosi

- In caso di fallimento restano trace e screenshot, come da `playwright.config.ts`. Ogni spec che usa l'accesso dell'amministratore o dell'operatore, dal modulo o dall'API, deve spegnere la trace: conterrebbe la password e il cookie di sessione.
- Utilizzare la trace per identificare la causa del problema.
- Un test intermittente (flaky) deve essere analizzato e corretto, non semplicemente rilanciato fino a quando passa.
- Non utilizzare retry per nascondere problemi di affidabilità.
- Eseguire i test interessati dopo ogni modifica e l'intera suite prima del rilascio.

## 8. Quando un test fallisce

- Di solito è sbagliata l'applicazione, non lo spec: correggi prima il codice.
- Il risultato atteso viene dal flusso richiesto o dai criteri di accettazione, mai da ciò che la pagina mostra oggi.
- Per far passare uno spec non puoi: cambiare il testo o il risultato atteso, togliere o indebolire un'asserzione, usare `test.skip`, `test.fixme` o `test.only`, cancellarlo, allungare i timeout, aggiungere retry, usare un selettore più largo che accetta anche l'errore.
- Se il flusso richiesto cambia, cambia anche lo spec: aggiornalo per primo, guardalo fallire, poi modifica il codice. Il cambio del requisito lo decide l'utente, non il modello.
- Se pensi che lo spec sia sbagliato, fermati: spiega perché e aspetta l'autorizzazione esplicita. Solo dopo puoi cambiarlo.

## 9. Sicurezza

- Non esporre credenziali, token o dati personali nei log, negli screenshot o nelle trace condivise.
- Utilizzare esclusivamente ambienti e account di test.
- Non eseguire test distruttivi su database o servizi di produzione.

## Principio generale

I test E2E devono verificare che l'applicazione funzioni correttamente dal punto di vista dell'utente, in condizioni ripetibili, isolate e affidabili.
