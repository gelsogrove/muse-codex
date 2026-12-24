Gruppi 1-5: prima pull request, solo server. Gruppi 6-8: seconda, dopo l'unione della pagina `/admin` (design, «Migration Plan»).

## 1. Preparazione

- [x] 1.1 Avere le risposte alle domande 1-6 del design
- [x] 1.2 Eseguire `npm run test:unit`: i test esistenti passano

## 2. Dominio (TDD)

- [x] 2.1 `domain/holidays.ts`: `isHoliday`, con Pasqua calcolata per anno
- [x] 2.2 `domain/calendar.ts`: tipi, `INITIAL_CALENDAR` e `slotsOn` per inverno, estate, festivi e confini dei periodi
- [x] 2.3 `slotsOn`: chiusura settimanale con il mese di eccezione, chiusure speciali, giorno aperto o chiuso a mano
- [x] 2.4 Controllo della configurazione: periodi che coprono l'anno una volta sola, orari in ordine, visite dentro gli orari e distanti almeno 60 minuti. `INITIAL_CALENDAR` lo supera

## 3. Casi d'uso (TDD)

- [x] 3.1 `ports/calendarStore.ts`, `getCalendarSettings` e `saveCalendarSettings`: una configurazione rifiutata non si salva
- [x] 3.2 `setCalendarDay`: salva l'eccezione, o la cancella se il giorno torna allo stato previsto dalle regole
- [x] 3.3 `listCalendarDays`: tutti i giorni di un mese, con le eccezioni

## 4. Adapter del backend

- [x] 4.1 `backend/migrations/<data>-calendar.sql`: `calendar_settings` e `calendar_days`
- [x] 4.2 `adapters/outbound/postgres/postgresCalendarStore.ts` con test su un client finto: valori iniziali se non c'è niente di salvato, giorni letti come testo
- [x] 4.3 `calendarRouter.ts` registrato in `adminRouter.ts`: i quattro endpoint, con test del caso corretto e di ogni input non valido della specifica
- [x] 4.4 I due errori nuovi nell'elenco di `app.ts`, e la dipendenza in `createApp` e `server.ts`
- [x] 4.5 Se autorizzato (domanda 5), aggiornare la preparazione di `app.test.ts`, `admin.test.ts` e `session.test.ts` senza toccare le asserzioni
- [x] 4.6 Swagger dei quattro endpoint: il test esistente pretende 401 da ognuno

## 5. Chiusura della prima pull request

- [x] 5.1 Provare sullo stack acceso: valori iniziali, chiusura e riapertura di un giorno, configurazione cambiata, rifiutata e conservata dopo un riavvio
- [x] 5.2 Con le risposte alle domande 1, 3 e 4: `docs/prd/requisiti.md`, `docs/prd/flussi.md` e, se il museo ha risposto, `docs/prd/prd.md:20`
- [x] 5.3 Con la risposta alla domanda 2: spostare i criteri da `TASK-EPIC03-TASK02.md` a `TASK-EPIC02-TASK03.md`, con le aggiunte della decisione 7
- [x] 5.4 Rigenerare la pagina del corso con `node docs/harness-slide/build.mjs`
- [x] 5.5 `/verify`, copertura e `/review` con esito positivo

## 6. Schermata

- [x] 6.1 Avere le risposte alle domande 8-11 del design e la pagina `/admin` unita in `main`
- [x] 6.2 `frontend/src/api/calendar.ts` con test: lettura, salvataggio, rifiuto con i suoi codici, servizio non disponibile
- [x] 6.3 Calendario del mese con test: mesi avanti e indietro, giorno aperto e chiuso, tastiera, errore
- [x] 6.4 Tabella dei periodi e modulo di modifica con test: periodo cambiato, nuovo ed eliminato, messaggi di errore
- [x] 6.5 Chiusure speciali e «Salva» con test
- [x] 6.6 La schermata compare nell'area amministrativa; confronto con il disegno

## 7. Test end-to-end

- [x] 7.1 `e2e/admin-calendar.spec.ts` (il nome `admin-` lo esclude dalla prova su telefono): chiude un giorno, ricarica e lo ritrova chiuso; aggiunge una chiusura speciale, salva e la vede nel calendario; una configurazione rifiutata mostra il messaggio
- [x] 7.2 Ogni test usa un mese diverso: la suite passa due volte di seguito, anche in parallelo

## 8. Chiusura

- [x] 8.1 Confermato (domanda 7): `CLAUDE.md:7` e `.claude/rules/frontend.md` non parlano più di shadcn/ui
- [x] 8.2 `/verify`, copertura e `/review` con esito positivo
- [x] 8.3 Stato del task in `docs/jira/`, pagina del corso rigenerata e archiviazione della modifica OpenSpec
