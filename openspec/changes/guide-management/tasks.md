Gruppi 1-5: prima pull request, solo server. Gruppi 6-9: seconda, schermate (design, «Migration Plan»).

## 1. Preparazione

- [x] 1.1 Avere le risposte alle domande 1, 2 e 6-9 del design
- [x] 1.2 Eseguire `npm run test:unit`: i test esistenti passano

## 2. Dominio e casi d'uso (TDD)

- [x] 2.1 `domain/guides.ts`: tipi, le cinque lingue e `GuideNotFound`
- [x] 2.2 `ports/guideStore.ts`, `listGuides` e `createGuide`: una guida nuova è attiva
- [x] 2.3 `updateGuide`: non cambia lo stato, e rifiuta una guida che non esiste
- [x] 2.4 `setGuideActive`: disattiva e riattiva, e rifiuta una guida che non esiste

## 3. Adapter del backend

- [x] 3.1 `backend/migrations/<data>-guides.sql`: la tabella `guides`
- [x] 3.2 `adapters/outbound/postgres/postgresGuideStore.ts` con test su un client finto: dati letti e scritti, guida che non esiste. L'ordine dell'elenco sta in `listGuides`: quello del database dipende da come è installato
- [x] 3.3 Spostare i controlli generici di `calendarInput.ts` in un file comune: i test del calendario passano senza modifiche
- [x] 3.4 Controllo dei dati di una guida: nome, cognome, telefono, email, lingue, disponibilità e assenze
- [x] 3.5 `guidesRouter.ts` registrato in `adminRouter.ts`: i quattro endpoint, con test del caso corretto e di ogni input non valido della specifica, e un test che i dati inviati non finiscono nel log

## 4. Collegamento

- [x] 4.1 `GUIDE_NOT_FOUND` nell'elenco di `app.ts`, e la dipendenza in `createApp` e `server.ts`
- [x] 4.2 Se autorizzato (domanda 8), aggiornare la preparazione di `app.test.ts`, `admin.test.ts`, `session.test.ts` e `calendar.test.ts` senza toccare le asserzioni
- [x] 4.3 Swagger dei quattro endpoint: il test esistente pretende 401 da ognuno

## 5. Chiusura della prima pull request

- [x] 5.1 Provare sullo stack acceso: guida creata, modificata, disattivata, riattivata e conservata dopo un riavvio
- [x] 5.2 Con le risposte alle domande 1, 2, 6 e 7: `docs/prd/glossario.md`, `docs/prd/requisiti.md`, `docs/prd/flussi.md` e `docs/prd/ruoli.md`
- [x] 5.3 Con le risposte alle domande 4 e 5: spostare i criteri da `TASK-EPIC03-TASK03.md` a `TASK-EPIC02-TASK03.md`, e scrivere al loro posto quelli della decisione 1
- [x] 5.4 Aggiungere le guide alla nota di `.claude/todo.md:24`
- [x] 5.5 Rigenerare la pagina del corso con `node docs/harness-slide/build.mjs`
- [x] 5.6 `/verify`, copertura e `/review` con esito positivo

## 6. Menu e avviso

- [x] 6.1 Avere le risposte alle domande 3, 10, 11 e 13 del design
- [ ] 6.2 `AdminLayout` con test: voci, pagina corrente, tastiera. `main.tsx` sceglie la schermata da `/admin` e `/admin/guide`
- [ ] 6.3 Hook per le modifiche non salvate (TDD), usato dalla schermata del calendario: i test esistenti passano senza modifiche

## 7. Schermata «Guide»

- [ ] 7.1 Spostare in file comuni le chiamate, gli stili e il messaggio condivisi con il calendario (decisione 12): nessun test cambia
- [ ] 7.2 `frontend/src/api/guides.ts` con test: lettura, creazione, modifica, stato, rifiuto, sessione scaduta, servizio non disponibile
- [ ] 7.3 Righe della tabella della disponibilità (TDD): gli inizi di tutti i periodi, senza doppioni e in ordine
- [ ] 7.4 Elenco delle guide con test: righe, elenco vuoto, errore
- [ ] 7.5 Scheda con test: dati (nome e cognome si inviano senza spazi ai bordi, che cambierebbero l'ordine dell'elenco), lingue, errori vicino ai campi, salvataggio e ritorno all'elenco, conferma per le modifiche non salvate
- [ ] 7.6 Tabella della disponibilità e assenze con test: caselle, tastiera, assenza aggiunta e tolta
- [ ] 7.7 «Disattiva guida» e «Riattiva guida» con test; confronto con i disegni

## 8. Test end-to-end

- [ ] 8.1 `e2e/admin-guides.spec.ts`: dal menu crea una guida con lingue e orari, ricarica e la ritrova; la disattiva e la riattiva; una guida senza lingue non si salva
- [ ] 8.2 Ogni test crea la sua guida con un cognome unico: la suite passa due volte di seguito, anche in parallelo

## 9. Chiusura

- [ ] 9.1 `/verify`, copertura e `/review` con esito positivo
- [ ] 9.2 Stato del task in `docs/jira/`, pagina del corso rigenerata e archiviazione della modifica OpenSpec
