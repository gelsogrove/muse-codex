## 1. Limiti dei partecipanti (TDD)

- [x] 1.1 Eseguire `npm run test:unit`: i test esistenti passano
- [x] 1.2 Test in `backend/src/domain/groupLimits.test.ts`, visti fallire: 3 e 17 rifiutati, 4 e 16 accettati, tariffe gratuite contate, limiti diversi da quelli iniziali
- [x] 1.3 Codice minimo in `backend/src/domain/groupLimits.ts`, senza la conferma: i test passano

## 2. Conferma dell'amministratore (TDD)

- [x] 2.1 Test visto fallire: 3 e 17 accettati con la conferma
- [x] 2.2 Parametro `confirmedByAdmin`: tutti i test passano

## 3. Verifica e review

- [x] 3.1 `/verify` e `npm run test:coverage` passano
- [x] 3.2 `/review`: due verdetti «passa»

## 4. Documentazione

- [x] 4.1 `TASK-EPIC02-TASK03.md`: aggiungere il sotto-task «Applicare i limiti dei partecipanti con il controllo di TASK-EPIC02-TASK01, senza possibilità di conferma» e i criteri «Il server rifiuta un gruppo fuori dai limiti» e «Il server rifiuta un gruppo di 0 persone»
- [x] 4.2 `TASK-EPIC03-TASK04.md` e `TASK-EPIC03-TASK06.md`: aggiungere il criterio «Un gruppo di 0 persone viene rifiutato, anche con la conferma»
- [x] 4.3 Stato `Fatto` in `TASK-EPIC02-TASK01.md` e in `docs/jira/README.md`
- [x] 4.4 Rigenerare la pagina del corso con `node docs/harness-slide/build.mjs`
