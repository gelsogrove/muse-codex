---
paths:
  - "frontend/**/*.test.ts"
  - "frontend/**/*.test.tsx"
  - "backend/**/*.test.ts"
---

# Test unitari (Jest)

Questa regola vale per i file `*.test.ts` e `*.test.tsx` dentro `frontend/` e `backend/`. Gli spec Playwright non rientrano qui: vedi `e2e-testing.md`.

## Principi
- Un test verifica un comportamento, e il nome lo dice: `rejects a booking for a past date`.
- Struttura Arrange / Act / Assert, senza logica condizionale (`if`, cicli) dentro il test.

## Quando un test fallisce
- Di solito è sbagliato il codice, non il test: correggi prima il codice.
- Il valore atteso viene dal requisito o dal criterio di accettazione del task, mai dall'output attuale del codice. Copiare nel test un risultato sbagliato nasconde l'errore invece di trovarlo.
- Per far passare un test non puoi: cambiare il valore atteso, togliere o indebolire un'asserzione, saltarlo o isolarlo (`it.skip`, `xit`, `it.only`), cancellarlo, aggiungere un mock che nasconde l'errore, catturare e ignorare l'eccezione.
- Se il requisito cambia, cambia anche il test: aggiornalo per primo, guardalo fallire, poi modifica il codice. Il cambio del requisito lo decide l'utente, non il modello.
- Se pensi che il test sia sbagliato, fermati: spiega perché e aspetta l'autorizzazione esplicita. Solo dopo puoi cambiarlo.

## Cosa testare
- Domain e application (backend): regole di business e casi d'uso, senza database né HTTP.
- Componenti frontend con logica o comportamenti significativi, con React Testing Library.
- Ogni endpoint nuovo ha almeno un test del caso corretto e uno con input non valido.

## Metodo TDD
- Per dominio e casi d'uso del backend, e per la logica di business del frontend (funzioni e hook che calcolano, validano o trasformano dati, senza interfaccia), il ciclo è: scrivi il test, eseguilo e verifica che fallisca per la ragione attesa, scrivi il codice minimo che lo fa passare, poi rifattorizza con i test verdi.
- Un test che passa subito non dimostra nulla: va capito perché, prima di andare avanti.
- Il codice scritto non va oltre quanto richiesto dal test corrente.

## Mock
- Si sostituiscono solo le porte (interfacce verso l'esterno), le chiamate HTTP del frontend in `frontend/src/api/` e, negli adattatori in uscita, il client della libreria (per esempio il `Pool` di PostgreSQL).
- Mai mockare il dominio o i componenti che il test vuole verificare.
- I mock restano semplici: restituiscono dati fittizi e registrano le chiamate. Niente mock che reimplementano la logica.
- Un mock di una porta deve avere la stessa firma dell'interfaccia; il compilatore TypeScript deve accettarlo.

## Dati
- Solo dati fittizi nei test.
- Nessuna chiamata di rete reale e nessun accesso al database di sviluppo dai test unitari.
