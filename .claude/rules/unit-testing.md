---
paths:
  - "frontend/**/*.test.ts"
  - "frontend/**/*.test.tsx"
  - "backend/**/*.test.ts"
---

# Test unitari (Jest)

Questa regola vale per i file `*.test.ts` e `*.test.tsx` dentro `frontend/` e `backend/`. Gli spec Playwright non rientrano qui: vedi `e2e-testing.md`. I test `*.integration.test.ts` non rientrano qui: vedi `integration-testing.md`.

## Principi
- Un test verifica un comportamento, e il nome lo dice: `rejects a booking for a past date`.
- Struttura Arrange / Act / Assert, senza logica condizionale (`if`, cicli) dentro il test.
- Un test che fallisce per una ragione sbagliata va corretto. Non va mai cancellato per far passare la suite.
- Non modificare un test per farlo passare: correggi il codice. Cambiare un test richiede autorizzazione esplicita.

## Cosa testare
- Domain e application (backend): regole di business e casi d'uso, senza database né HTTP.
- Componenti frontend con logica o comportamenti significativi, con React Testing Library.
- Ogni endpoint nuovo ha almeno un test del caso corretto e uno con input non valido (la copertura delle route è nei test di integrazione).

## Metodo TDD
- Per dominio e casi d'uso del backend, il ciclo è: scrivi il test, eseguilo e verifica che fallisca per la ragione attesa, scrivi il codice minimo che lo fa passare, poi rifattorizza con i test verdi.
- Un test che passa subito non dimostra nulla: va capito perché, prima di andare avanti.
- Il codice scritto non va oltre quanto richiesto dal test corrente.

## Mock
- Si sostituiscono solo le porte (interfacce verso l'esterno) e le chiamate HTTP del frontend in `frontend/src/api/`.
- Mai mockare il dominio o i componenti che il test vuole verificare.
- I mock restano semplici: restituiscono dati fittizi e registrano le chiamate. Niente mock che reimplementano la logica.
- Un mock di una porta deve avere la stessa firma dell'interfaccia; il compilatore TypeScript deve accettarlo.

## Dati
- Solo dati fittizi nei test.
- Nessuna chiamata di rete reale e nessun accesso al database di sviluppo dai test unitari.
