---
paths:
  - "e2e/**/*.spec.ts"
---

# Test end-to-end (Playwright)

Questa regola vale per i file di test `*.spec.ts` dentro `e2e/` (qui «spec» è un test di Playwright, non una specifica di OpenSpec).  
I test unitari seguono le regole definite in `unit-testing.md`.

## Cosa testare

- Verificare i principali flussi di visitatori, amministratore e operatore, dall'inizio alla fine.
- Ogni test deve rappresentare un flusso significativo, ad esempio prenotare una visita e ricevere la conferma.
- Non verificare ogni dettaglio dell'interfaccia: quello è compito dei test unitari e dei test dei componenti.
- Testare anche gli scenari negativi più importanti, come disponibilità esaurita o prenotazione non valida.

## Selezione degli elementi

- Preferire selettori accessibili: `getByRole()`, `getByLabel()`, `getByText()`.
- Utilizzare `data-testid` solo quando non esiste un selettore accessibile e stabile.
- Non utilizzare selettori basati su classi CSS o sulla struttura interna del DOM (l'albero degli elementi della pagina).
- Preferire nomi e ruoli che riflettano il comportamento percepito da chi usa l'applicazione.

## Affidabilità e isolamento

- Ogni test deve partire da uno stato noto e poter essere eseguito autonomamente.
- I test non devono dipendere dall'ordine di esecuzione.
- I test devono poter essere eseguiti in parallelo senza interferenze sui dati.
- Utilizzare le fixture di Playwright (preparazioni riutilizzate da più test) per condividere dati e risorse comuni.
- Evitare stato globale condiviso tra test.
- Non utilizzare `waitForTimeout()` o pause fisse.

## Organizzazione del codice

- Evitare duplicazioni di codice nei test.
- Utilizzare funzioni helper (di supporto) o Page Objects (oggetti che raccolgono le azioni su una pagina) quando migliorano realmente la manutenibilità.
- Non introdurre astrazioni inutili per test semplici.
- Mantenere ogni test leggibile e focalizzato su un singolo scenario.
- Utilizzare nomi descrittivi per test e fixture.

## Dati di test

- `npm run test:e2e` avvia un ambiente separato (`e2e/environment.ts`), con un database vuoto ricreato a ogni lancio: i dati di sviluppo non si toccano. Ogni test crea i dati che gli servono con le fixture di `e2e/fixtures.ts`.
- Lo stato noto da cui parte la suite (l'insieme dei test) è il database vuoto: niente dati seed (dati precaricati).
- Nessun dato reale di visitatori, nemmeno durante le prove.
- Le credenziali devono arrivare da variabili d'ambiente o da un sistema sicuro di gestione dei segreti.
- Non inserire password, token o dati sensibili direttamente nei file di test.
- Utilizzare dati indipendenti per evitare collisioni tra test paralleli.
- Non dipendere da servizi esterni non controllati: utilizzare mock (oggetti finti che sostituiscono quelli veri) o risposte simulate quando necessario.

## Asserzioni

- Preferire le asserzioni di Playwright che attendono da sole (web-first), ad esempio `toBeVisible()`, `toHaveText()` e `toBeEnabled()`: così non si verifica prima che l'interfaccia abbia raggiunto lo stato atteso.
- Verificare il risultato osservabile da chi usa l'applicazione, non dettagli interni dell'implementazione.
- Ogni test deve verificare chiaramente il proprio risultato finale.

## Esecuzione e diagnosi

- In caso di fallimento restano la trace (la registrazione di ciò che il browser ha fatto durante il test) e lo screenshot, come da `playwright.config.ts`. Ogni file di test che usa l'accesso dell'amministratore o dell'operatore, dal modulo o dall'API, deve spegnere la trace: conterrebbe la password e il cookie di sessione.
- Se la trace c'è, usarla per trovare la causa; altrimenti usare lo screenshot e il messaggio di errore.
- Un test intermittente (flaky) deve essere analizzato e corretto, non semplicemente rilanciato fino a quando passa.
- Non utilizzare retry (nuovi tentativi automatici) per nascondere problemi di affidabilità.
- Eseguire i test interessati dopo ogni modifica e l'intera suite prima del rilascio.
- Un solo lancio dei test end-to-end alla volta su questo computer, perché l'ambiente di test ha un nome solo (`museo-codex-e2e`): prima di lanciarli, controlla con `docker ps` che non sia già acceso.

## Quando un test fallisce

La regola di `.claude/rules/unit-testing.md` è ripetuta qui perché questa si carica da sola sui test end-to-end.

- Di solito è sbagliata l'applicazione, non il test: correggi prima il codice.
- Il risultato atteso viene dal flusso richiesto o dai criteri di accettazione, mai da ciò che la pagina fa oggi.
- Per far passare un test NON puoi: cambiare il testo o il risultato atteso, togliere o indebolire un'asserzione, cancellare il test, saltarlo o isolarlo (`test.skip`, `test.fixme`, `test.only`), allungare i timeout, aggiungere retry, usare un selettore più largo che accetta anche l'errore.
- Per cambiare o togliere ciò che un test esistente verifica serve l'autorizzazione dell'utente. Un piano approvato (o una modifica OpenSpec approvata) vale come autorizzazione solo se l'elenco dei test esistenti da cambiare (file, cosa verificano oggi, cosa verificheranno) è stato mostrato all'utente in chat prima del suo sì.
- Se il flusso richiesto cambia, aggiorna il test per primo (con l'autorizzazione dell'utente), guardalo fallire, poi modifica il codice.
- Il cambio del requisito lo decide l'utente, non il modello.
- Se pensi che il test sia sbagliato, fermati: spiega perché e aspetta l'autorizzazione esplicita dell'utente. Solo dopo puoi cambiarlo.

## Sicurezza

- Non esporre credenziali, token o dati personali nei log, negli screenshot o nelle trace condivise.
- Utilizzare esclusivamente ambienti e account di test.
- Non eseguire test distruttivi su database o servizi di produzione.

## Principio generale

I test end-to-end devono verificare che l'applicazione funzioni correttamente dal punto di vista di chi la usa, in condizioni ripetibili, isolate e affidabili.
