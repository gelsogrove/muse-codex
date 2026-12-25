Una sola pull request (design, «Migration Plan»).

## 1. Preparazione

- [x] 1.1 Avere le risposte alle domande 1-7 del design, e correggere specifiche e design se cambiano le ipotesi
- [x] 1.2 Eseguire `npm run test:unit`: i test esistenti passano

## 2. Dominio e casi d'uso (TDD)

- [x] 2.1 `domain/groupLimits.ts`: `InvalidGroupLimits` e il controllo del minimo non più alto del massimo
- [x] 2.2 `domain/pricesAndLimits.ts` con il tipo e `INITIAL_PRICES_AND_LIMITS`, `ports/pricesAndLimitsStore.ts`, `getPricesAndLimits` e `savePricesAndLimits`: una configurazione rifiutata non si salva

## 3. Adapter del backend

- [x] 3.1 `backend/migrations/<data>-prices-and-limits.sql`: la tabella `prices_and_limits`. Il nome del file viene dopo quelli già uniti
- [x] 3.2 `adapters/outbound/postgres/postgresPricesAndLimitsStore.ts` con test su un client finto: valori iniziali se non c'è niente di salvato, lettura e salvataggio
- [x] 3.3 `pricesAndLimitsInput.ts` e `pricesAndLimitsRouter.ts` registrato in `adminRouter.ts`: i due endpoint, con test del caso corretto, di ogni input non valido della specifica e del 403
- [x] 3.4 `INVALID_GROUP_LIMITS` nell'elenco di `app.ts`, e la dipendenza in `createApp` e `server.ts`
- [x] 3.5 Se autorizzato (domanda 4), aggiungere l'oggetto finto in `app.test.ts`, `admin.test.ts`, `session.test.ts`, `calendar.test.ts` e `guides.test.ts` senza toccare i valori attesi
- [x] 3.6 Swagger dei due endpoint: il test esistente pretende 401 da ognuno

## 4. Schermata

- [x] 4.1 Conversione tra centesimi e testo in euro (TDD): 700 e «7», 750 e «7,50», «7,5», «7.50», e nessun errore di arrotondamento
- [x] 4.2 Spostare in `api/http.ts` il salvataggio con i codici di errore, e in un file comune lo stile dell'etichetta verde (decisione 8): nessun test cambia
- [x] 4.3 `frontend/src/api/pricesAndLimits.ts` con test: lettura, salvataggio, i due rifiuti, sessione scaduta, servizio non disponibile
- [x] 4.4 `PricesAndLimitsPage` con test per ogni scenario della specifica, compresi il limite tolto, il minimo più alto del massimo e le modifiche non salvate; confronto con il disegno
- [x] 4.5 Se autorizzato (domanda 4), aggiornare per primo `AdminLayout.test.tsx`; poi la voce in `AdminLayout` e l'indirizzo in `main.tsx`

## 5. Test end-to-end

- [x] 5.1 `e2e/admin-prices.spec.ts` (il nome `admin-` lo esclude dalla prova su telefono): dal menu cambia un prezzo con i centesimi e il limite di visite contemporanee, ricarica e li ritrova; un minimo più alto del massimo mostra il messaggio e non cambia niente

## 6. Chiusura

- [x] 6.1 Provare sullo stack acceso che i valori salvati restano dopo un riavvio
- [x] 6.2 Con le risposte alle domande 2, 3 e 5: `docs/prd/requisiti.md:32`. Con quelle alle domande 8 e 9: `docs/prd/requisiti.md` e `TASK-EPIC02-TASK03.md`
- [x] 6.3 Con la risposta alla domanda 1: spostare i criteri da `TASK-EPIC03-TASK05.md` a `TASK-EPIC02-TASK03.md`, e scrivere quelli della decisione 1
- [x] 6.4 Aggiungere prezzi e limiti alla nota di `.claude/todo.md:24`
- [x] 6.5 `/verify`, copertura e `/review` con esito positivo
- [x] 6.6 Stato del task in `docs/jira/`, archiviazione della modifica OpenSpec e pagina del corso rigenerata con `node docs/harness-slide/build.mjs`
