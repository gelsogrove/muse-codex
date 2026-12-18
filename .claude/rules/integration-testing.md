---
paths:
  - "backend/**/*.integration.test.ts"
---

# Test di integrazione (backend)

Questa regola si applica ai file `*.integration.test.ts` dentro `backend/`. I test unitari sono in `unit-testing.md`; i test end-to-end sono in `e2e-testing.md`.

## Cosa testare
- Gli adapter outbound, cioè i repository, contro un database PostgreSQL reale.
- Gli adapter inbound, cioè le route Express, chiamando l'applicazione HTTP vera.
- Ogni endpoint nuovo ha almeno un test del caso corretto e uno con input non valido.

## Database di test
- Il database di test è separato da quello di sviluppo e non si usa mai il database di produzione.
- Prima della suite il database viene riportato allo stato noto con le migrazioni e il seed di dati fittizi.
- Ogni test parte da uno stato pulito: le modifiche di un test non devono influenzare il successivo.

## Dati
- Seed e fixture usano solo dati fittizi.
- Le stringhe di connessione arrivano da variabili d'ambiente, mai scritte nel test.
