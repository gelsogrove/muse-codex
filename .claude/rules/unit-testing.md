---
paths:
  - "frontend/**/*.test.ts"
  - "frontend/**/*.test.tsx"
  - "backend/**/*.test.ts"
---

# Test unitari (Jest)

Questa regola vale per i file `*.test.ts` e `*.test.tsx` dentro `frontend/` e `backend/`. I test end-to-end di Playwright hanno la loro regola, `e2e-testing.md`: di questa li riguarda solo la parte comune su come modificare i test.

## Principi
- Un test verifica un comportamento, e il nome lo dice: `rejects a booking for a past date`.
- Struttura Arrange / Act / Assert (prepara, esegui, verifica), senza logica condizionale (`if`, cicli) dentro il test.

## Quando un test fallisce
Qui c'è la regola comune su come modificare i test; per i test end-to-end è ripetuta, con le sue aggiunte, in `e2e-testing.md`.

- Di solito è sbagliato il codice, non il test: correggi prima il codice.
- Il valore atteso viene dal requisito o dal criterio di accettazione del task, mai dall'output attuale del codice. Copiare nel test un risultato sbagliato nasconde l'errore invece di trovarlo.
- I test nuovi si scrivono liberamente.
- Per cambiare o togliere ciò che un test esistente verifica serve l'autorizzazione dell'utente. Un piano approvato (o una modifica OpenSpec approvata) vale come autorizzazione solo se l'elenco dei test esistenti da cambiare (file, cosa verificano oggi, cosa verificheranno) è stato mostrato all'utente in chat prima del suo sì.
- Per far passare un test non puoi: cambiare il valore atteso, togliere o indebolire un'asserzione, saltarlo o isolarlo (`it.skip`, `xit`, `it.only`), cancellarlo, aggiungere un mock (oggetto finto che sostituisce quello vero) che nasconde l'errore, catturare e ignorare l'eccezione.
- Se il requisito cambia, cambia anche il test: con l'autorizzazione dell'utente, aggiornalo per primo, guardalo fallire, poi modifica il codice. Il cambio del requisito lo decide l'utente, non il modello.
- Se pensi che il test sia sbagliato, fermati: spiega perché e aspetta l'autorizzazione esplicita. Solo dopo puoi cambiarlo.

## Cosa testare
- Dominio e casi d'uso (backend): le regole di business, senza database né HTTP.
- Componenti frontend, con React Testing Library: ogni componente riutilizzabile ha il suo test; uno usato da una sola pagina solo se ha logica o comportamenti significativi.
- Ogni endpoint nuovo ha almeno un test del caso corretto e uno con input non valido.

## Metodo TDD
- Per dominio e casi d'uso del backend, e per la logica di business del frontend (funzioni e hook che calcolano, validano o trasformano dati, senza interfaccia), il ciclo è: scrivi il test, eseguilo e verifica che fallisca per la ragione attesa, scrivi il codice minimo che lo fa passare, poi migliora il codice senza cambiarne il comportamento, con i test verdi.
- Un test che passa subito non dimostra nulla: va capito perché, prima di andare avanti.
- Il codice scritto non va oltre quanto richiesto dal test corrente.

## Mock
- Si sostituiscono solo le porte (interfacce verso l'esterno), le chiamate HTTP del frontend in `frontend/src/api/` e, negli adattatori in uscita, il client della libreria (per esempio il `Pool` di PostgreSQL).
- Mai sostituire con un oggetto finto il dominio o i componenti che il test vuole verificare.
- I mock restano semplici: restituiscono dati fittizi e registrano le chiamate. Niente mock che reimplementano la logica.
- Un mock di una porta deve avere la stessa firma dell'interfaccia; il compilatore TypeScript deve accettarlo.

## Dati
- Solo dati fittizi nei test.
- Nessuna chiamata di rete reale e nessun accesso al database di sviluppo dai test unitari.
