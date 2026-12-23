Gruppi 1-5: prima pull request. Gruppi 6-9: seconda (design, «Migration Plan»). Se l'utente ne vuole una sola, l'ordine non cambia.

## 1. Preparazione

- [x] 1.1 Avere le risposte alle domande 1-5 del design, o almeno alle 3 e 5 per iniziare dal backend
- [x] 1.2 Eseguire `npm run test:unit`: i test esistenti passano

## 2. Migrazioni

- [x] 2.1 `adapters/outbound/postgres/migrate.ts` con test su un client finto: applica solo le mancanti, in ordine, ognuna in una transazione; un errore annulla e si propaga
- [x] 2.2 `backend/migrations/<data>-access.sql`: `users`, `sessions`, `login_attempts`
- [x] 2.3 `server.ts` applica le migrazioni prima di mettersi in ascolto

## 3. Dominio e casi d'uso (TDD)

- [x] 3.1 `domain/password.ts`: hash e verifica con scrypt
- [x] 3.2 `domain/access.ts`: ruoli, `Admin` con costruttore privato, errori, limiti (5 tentativi, 15 minuti, 8 ore)
- [x] 3.3 `ports/accessStore.ts` e `application/login.ts`: credenziali corrette, password sbagliata, utente inesistente, blocco anche con la password giusta, conteggio prima della verifica, azzeramento dopo il successo
- [x] 3.4 `application/authenticateAdmin.ts`: sessione assente, sconosciuta, scaduta, ruolo diverso, amministratore
- [x] 3.5 `application/logout.ts` e `application/createAdmin.ts`

## 4. Adapter del backend

- [x] 4.1 `adapters/outbound/postgres/postgresAccessStore.ts` con test su un client finto; il conteggio dei tentativi è una sola istruzione SQL
- [x] 4.2 `POST /session` e `DELETE /session` con test: successo, input non valido, corpo non JSON, attributi del cookie
- [x] 4.3 Router `/admin` con il controllo davanti, `adminOf(response)` e `GET /admin/me`, con test di 200, 401, 403 e percorso inesistente
- [x] 4.4 `handleError`: codici del dominio e, per i 4xx, nessun messaggio nel log; test con un JSON malformato che contiene una password
- [x] 4.5 Log degli accessi rifiutati, con test che né password né nome digitato compaiano
- [x] 4.6 Swagger dei tre endpoint, e il test che pretende 401 da ogni endpoint documentato non pubblico
- [x] 4.7 Se autorizzato (domanda 5), aggiornare la preparazione di `app.test.ts` senza toccare le asserzioni
- [x] 4.8 `adapters/inbound/cli/createAdmin.ts`, escluso dalla copertura come `server.ts`

## 5. Chiusura della prima pull request

- [x] 5.1 Provare sullo stack acceso: due avvii di seguito, creazione dell'amministratore, accesso, `GET /admin/me`, blocco al sesto tentativo, uscita
- [x] 5.2 `README.md`: creare l'amministratore e cambiargli la password; come nascono le migrazioni sta in `.claude/rules/backend.md`
- [x] 5.3 `.claude/todo.md`: nota sul ruolo del database (domanda 9) e limite per indirizzo prima della produzione
- [x] 5.4 Se confermate, le regole di accesso in `docs/prd/requisiti.md` (domanda 6) e la regola in `.claude/rules/backend.md` (domanda 10)
- [x] 5.5 `/verify` e `/review` con esito positivo

## 6. Stili e navigazione

- [ ] 6.1 Installare `sass` e aggiungere i tipi di Vite per i file `.module.scss`
- [ ] 6.2 `styles/main.scss`, `abstracts/_variables.scss` con i valori del disegno, `base/_base.scss`
- [ ] 6.3 `main.tsx` sceglie tra `/` e `/admin`, caricata con `React.lazy`

## 7. Pagina di accesso

- [ ] 7.1 `frontend/src/api/access.ts` con test: accesso (riuscito, credenziali sbagliate, bloccato, non disponibile), sessione attuale, uscita
- [ ] 7.2 `pages/admin/LoginForm.tsx` con stile e test: etichette, invio da tastiera, messaggi in `role="alert"`, pulsante disattivato durante l'invio
- [ ] 7.3 `pages/admin/AdminPage.tsx` con test: caricamento, modulo, area con «Esci», servizio non disponibile; testi in italiano dentro un elemento `lang="it"`
- [ ] 7.4 Confrontare la pagina con il disegno

## 8. Test end-to-end

- [ ] 8.1 Porte configurabili in `docker-compose.yml`: `API_HOST_PORT` e `WEB_HOST_PORT`, con i valori di oggi se mancano
- [ ] 8.2 Ambiente `museo-codex-e2e`: `pretest:e2e` che elimina il suo volume, `playwright.config.ts` che lo avvia sulle sue porte e lo ferma alla fine, spec amministrativi solo su `desktop`
- [ ] 8.3 Fixture che crea un amministratore con nome casuale tramite il comando
- [ ] 8.4 `e2e/admin-access.spec.ts`: entra, ricarica, esce; password sbagliata; blocco al sesto tentativo anche con la password giusta
- [ ] 8.5 Lanciare la suite due volte di seguito con lo sviluppo acceso: passa, e i dati di sviluppo non cambiano

## 9. Chiusura

- [ ] 9.1 `README.md`: indirizzo `/admin`, nuove variabili facoltative, ambiente dei test, limite di Safari in locale se confermato; `e2e-testing.md:45`, `frontend.md:39` e la skill `create-e2e-test` non dicono più che mancano stili e database di test
- [ ] 9.2 `/verify`, copertura e `/review` con esito positivo
- [ ] 9.3 Stato del task in `docs/jira/` e archiviazione della modifica OpenSpec
