## Context

- Il backend ha solo `GET /health`. Non ci sono tabelle, migrazioni, utenti, sessioni, stili né navigazione: questo task li introduce tutti.
- Il browser chiama `/api` sulla stessa origine e Vite inoltra all'API togliendo `/api` (`vite.config.mts:11-16`). Non c'è CORS.
- Il disegno «Accesso amministratore» mostra solo il modulo. Non mostra errori, uscita, recupero password.
- Il PRD dice che l'amministratore «entra con le proprie credenziali e usa dal computer un'area solo in italiano» (`docs/prd/ruoli.md:13`). Non parla di durata della sessione, tentativi, uscita o numero di amministratori: qui sono ipotesi, elencate in fondo.
- `TASK-EPIC04-TASK01` (operatore) userà lo stesso meccanismo.

## Goals / Non-Goals

**Goals:**
- Un controllo dei permessi unico, che gli altri task di EPIC03 ereditano senza scriverlo.
- La base minima per salvare dati: migrazioni e ambiente di test.
- Una sola dipendenza nuova.

**Non-Goals:**
- Accesso dell'operatore, schermate e menu amministrativi, gestione degli utenti da interfaccia, recupero autonomo della password, secondo fattore, produzione.

## Decisions

**1. Migrazioni: file SQL e un piccolo programma nostro.**
I file stanno in `backend/migrations/AAAA-MM-GG-nome.sql`. All'avvio l'API crea, se manca, la tabella `schema_migrations`, applica in ordine di nome i file che non vi compaiono, ognuno in una transazione, e solo dopo si mette in ascolto. Se una fallisce, l'API non parte. Usa una connessione dedicata: quella delle richieste ha un limite di 2 secondi.
La data nel nome evita che due branch paralleli scelgano lo stesso numero. Solo in avanti: per annullare si scrive una migrazione nuova.
Alternativa: `node-pg-migrate`. Aggiunge annullamento e blocco tra processi, che oggi non servono, e una dipendenza di produzione.

**2. Tre tabelle.**

| Tabella | Colonne |
|---|---|
| `users` | `id`, `username` (unico), `password_hash`, `role` (`admin` o `operator`) |
| `sessions` | `token_hash` (chiave), `user_id`, `expires_at` |
| `login_attempts` | `username` (chiave), `attempts`, `first_at` |

Il ruolo c'è da subito perché il controllo dei permessi sia vero e provabile, compreso il 403. Entrambi i valori sono ruoli del PRD, ma niente in questo task crea un operatore.
Alternativa: nessun ruolo, aggiunto da EPIC04. Una colonna in meno oggi, ma fino ad allora «ha una sessione» varrebbe «è amministratore».

**3. Password con `scrypt` di Node.** N=2^15, r=8, p=3, sale casuale per ogni password: un'opzione indicata da OWASP, circa 0,1 secondi a verifica. Il confronto è a tempo costante. Se il nome utente non esiste si verifica comunque un hash finto, così il tempo di risposta non lo rivela.
Le funzioni stanno in `domain/password.ts` e usano `node:crypto` direttamente: non è un sistema esterno, e una porta in più non darebbe nulla.
Alternativa: `bcrypt` o `argon2`. Equivalenti per questo uso, ma sono dipendenze.

**4. Sessioni nel database, codice nel cookie.** Il codice è di 32 byte casuali; il database ne salva solo l'hash SHA-256. Dura 8 ore dall'accesso, senza rinnovo. Ogni accesso crea un codice nuovo; uscire cancella la riga e toglie il cookie, anche se il database non risponde. Le risposte di `/admin` non si conservano nella cache (`no-store`). Le sessioni scadute si cancellano al primo accesso riuscito. La sessione si inserisce solo se l'hash della password è ancora quello verificato: così un accesso in corso non sopravvive al cambio della password.
Express sa scrivere i cookie; per leggerne uno bastano poche righe.
Alternative: `express-session` con `connect-pg-simple` (due dipendenze per tre query); token firmati JWT (l'uscita non li invalida, e la checklist di sicurezza lo chiede).

**5. Un solo punto di controllo, su tre livelli.**
- *Route:* tutti gli endpoint amministrativi si registrano su un unico router montato su `/admin`, e il controllo sta davanti al router. L'accesso è fuori, su `/session`: così `/admin` non ha eccezioni.
- *Casi d'uso:* ogni caso d'uso amministrativo riceve come primo parametro un `Admin`, una classe con costruttore privato e un membro privato, senza il quale TypeScript accetterebbe qualunque oggetto con un nome utente. L'unico modo di ottenerlo è superare il controllo del ruolo: chi lo dimentica non compila. La route lo prende con `adminOf(response)`, che risponde 401 se il controllo non è passato.
- *Test:* uno solo scorre gli endpoint descritti in Swagger e pretende 401 da tutti, tranne quelli in un elenco esplicito di pubblici.

`GET /admin/me` restituisce il nome utente. Serve alla pagina per sapere se c'è una sessione, ed è il primo endpoint protetto.
Alternativa: un controllo da aggiungere a ogni route. Basta dimenticarne uno.

**6. Limite ai tentativi: 5 in 15 minuti, per nome utente, nel database.** Il tentativo si conta *prima* di verificare la password, con un'unica istruzione `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`: richieste contemporanee non lo aggirano. I tentativi già bloccati non allungano il blocco. L'accesso riuscito azzera il conteggio e cancella le righe scadute degli altri nomi.
Non si conta per indirizzo: l'API vede solo quello del proxy.
Alternative: in memoria (si azzera a ogni riavvio e va limitata a mano); `express-rate-limit` (una dipendenza, e conta per indirizzo).

**7. Primo amministratore: un comando che genera la password.**
`docker compose exec api node dist/backend/adapters/inbound/cli/createAdmin.js <nome-utente>` crea l'utente e mostra la password una volta sola. Rilanciato sullo stesso nome, la cambia e chiude le sessioni aperte: è anche il recupero della password. Se il nome è di un utente con un altro ruolo, si ferma senza cambiare nulla. Una password casuale di 128 bit evita anche di dover inventare regole di robustezza.
Alternative: `ADMIN_PASSWORD` in `.env` (resta in chiaro nel file e nel container); password scelta a mano (serve un inserimento nascosto e una regola di robustezza, che il PRD non ha).

**8. Richieste da altri siti: tre difese già presenti, nessun token.** Il cookie `SameSite=Strict` non parte da altri siti; il corpo è accettato solo come `application/json`, che da un altro sito richiede un permesso preventivo del browser; quel permesso non arriva mai, perché non c'è CORS.
Regola per i task futuri: nessun `GET` modifica dati.
Alternativa: un token anti-CSRF. Utile se un giorno frontend e API stanno su domini diversi.

**9. Errori e log.** Gli errori del dominio diventano codici HTTP nel gestore esistente di `app.ts`. Si aggiunge il 429, che manca dall'elenco di `.claude/rules/backend.md:33`.
Il gestore attuale scrive nel log `error.message` (`app.ts:18`). Provato con la versione installata di Express: un JSON malformato produce `Unexpected token 'F', ..."password":FakeSecret"...`, cioè la password finirebbe nel log. Per gli errori 4xx si registra solo il codice; per i 5xx il messaggio o, se è vuoto, il codice dell'errore.

**10. Stili: solo Sass, per ora.** Le regole si contraddicono: `frontend.md:40` vuole SCSS per tutti gli stili, `CLAUDE.md:7` e `frontend.md:51` vogliono shadcn/ui nell'area amministrativa. Ma shadcn/ui richiede Tailwind, che dichiara di non essere pensato per lavorare con Sass e sconsiglia di affiancarlo ai CSS Modules.
Il modulo di accesso ha due campi e un pulsante HTML: shadcn/ui non gli darebbe nulla. Proposta: installare `sass`, usare i CSS Modules, e decidere su shadcn/ui nel primo task che ha bisogno di un componente complesso (`TASK-EPIC03-TASK02`, il calendario).
Di `frontend/src/styles/` si creano solo `main.scss`, `abstracts/_variables.scss` e `base/_base.scss`: le altre cartelle nascono quando servono.
Alternativa: subito Tailwind, il suo plugin per Vite, un alias dei percorsi e i pacchetti di shadcn/ui, con una regola che li ammette solo sotto `/admin`.

**11. Navigazione senza libreria.** Le pagine sono due: `/` e `/admin`. `main.tsx` sceglie in base all'indirizzo e carica `/admin` con `React.lazy`. Modulo e area condividono l'indirizzo: decide la sessione.
Alternativa: `react-router`. Da valutare quando l'area avrà più schermate.

**12. Dopo l'accesso: una pagina minima.** Titolo «Area amministrativa», nome utente e pulsante «Esci». Niente menu: le sue voci non porterebbero da nessuna parte. Lo aggiunge il task che costruisce la prima schermata.

**13. Test end-to-end su un ambiente separato.** Stesso `docker-compose.yml`, altro nome di progetto (`-p museo-codex-e2e`) e altre porte (web 5174, API 3001; quella del database la sceglie Docker, perché i test non la usano). Container e volume sono quindi distinti da quelli di sviluppo. `test:e2e` elimina quel volume, poi Playwright avvia tutto (non uno script `pretest:e2e`, che npm salta in silenzio se è impostato `ignore-scripts`): ogni volta si provano anche le migrazioni, e sempre sul codice attuale.
Servono due variabili facoltative nel Compose, `API_HOST_PORT` e `WEB_HOST_PORT`, come già `DB_HOST_PORT`.
Ogni test crea il proprio amministratore con il comando della decisione 7 e un nome casuale. Così i test sono indipendenti e nessuna password sta negli spec né in `.env`.
Gli spec amministrativi girano solo sul progetto `desktop`: l'area da telefono è fuori dalla prima versione (`docs/prd/obiettivi.md:17`).
Alternative: un secondo database nello stesso PostgreSQL (servono comunque una seconda API e un secondo web); il database di sviluppo svuotato a ogni lancio (cancella il lavoro di chi sviluppa).

**14. Struttura del backend.** Una sola porta, `ports/accessStore.ts`, con un solo adapter PostgreSQL; un file per caso d'uso (`login`, `logout`, `authenticateAdmin`, `createAdmin`).

## Risks / Trade-offs

- [Chi conosce il nome utente può tenerlo bloccato] → il blocco dura al massimo 15 minuti, non chiude le sessioni aperte, e il comando lo toglie. Il limite per indirizzo spetta al proxy di produzione.
- [Tante richieste con nomi diversi occupano la CPU, perché ogni verifica costa 0,1 secondi] → come sopra; da aggiungere a «Prima della produzione» in `.claude/todo.md`.
- [Safari, a differenza di Chrome e Firefox, non dovrebbe accettare cookie `Secure` su `http://localhost`: non verificato] → il `README.md` dice di usare Chrome o Firefox in locale. In produzione c'è HTTPS.
- [Le query, compreso il conteggio dei tentativi, non sono provate su un database vero dai test unitari] → le prova il test end-to-end, tranne la fine del blocco dopo 15 minuti, che resta coperta solo dalla lettura della query.
- [Ogni lancio dei test end-to-end ricrea l'ambiente] → qualche decina di secondi in più, in cambio di uno stato noto.
- [Due cartelle di lavoro usano lo stesso progetto Compose `museo-codex`, quindi stesse porte e stesso database] → non si accende lo sviluppo da entrambe insieme.

## Migration Plan

Non ci sono dati da convertire. Al primo avvio dopo l'aggiornamento l'API crea le tabelle; poi si lancia il comando che crea l'amministratore.
Per tornare indietro basta il codice precedente, che ignora le tabelle nuove.

**Due pull request.** La modifica è grande per una sola. Proposta: la prima con backend, migrazioni e comando (gruppi 1-5 dei task), la seconda con pagina, stili e ambiente di test (gruppi 6-9). La prima non dipende dalle scelte su shadcn/ui e test, si rivede da sola perché è la parte delicata, e sblocca i task che salvano dati. L'archiviazione di OpenSpec e lo stato «Fatto» arrivano con la seconda.

## Open Questions

**Tutte le ipotesi sono confermate dall'utente (23 dicembre 2026), compresa la modifica alla sola preparazione di `app.test.ts`.** Il `README.md` resta essenziale: si aggiunge solo come creare l'amministratore.

1. **shadcn/ui o SCSS** (blocca la pagina). Contraddizione tra `CLAUDE.md:7`, `frontend.md:40` e `frontend.md:51`. Ipotesi: solo Sass in questo task, shadcn/ui si decide in `TASK-EPIC03-TASK02`.
2. **Database di test** (blocca gli e2e; `e2e-testing.md:45` chiede la conferma). Ipotesi: ambiente separato, ricreato a ogni lancio.
3. **Primo amministratore** (blocca il comando). Ipotesi: password generata dal comando e mostrata una volta.
4. **Dipendenza `sass`** (blocca la pagina; `frontend.md:39` chiede la conferma). Ipotesi: sì. Senza, resterebbe il CSS semplice, contro le regole.
5. **Test esistente** (blocca le route). `createApp` riceve una dipendenza obbligatoria in più, e le quattro chiamate in `app.test.ts` (righe 15, 22, 35, 48) non compilano finché non la passano. Ipotesi: si aggiunge un oggetto finto alle chiamate, senza toccare nessuna asserzione. Renderla facoltativa eviterebbe la modifica, ma lascerebbe avviare un'API senza controllo degli accessi.
6. **Regole di accesso che il PRD non ha.** Ipotesi: 5 tentativi in 15 minuti, sessione di 8 ore dall'accesso, pulsante «Esci». Se confermate, si aggiungono a `docs/prd/requisiti.md`.
7. **Pagina dopo l'accesso.** Il disegno porta ad «Aperture e orari», che non esiste. Ipotesi: la pagina minima della decisione 12.
8. **Una o due pull request.** `CLAUDE.md:33` ne prevede una per task. Ipotesi: due.
9. **Ruolo del database con privilegi minimi.** `.claude/todo.md:20` lo lega alla prima migrazione, che è questa. Ipotesi: si rimanda a un task prima della produzione, perché chiede una seconda password in `.env` e una separazione tra chi migra e chi serve le richieste. Si corregge la nota nel todo.
10. **Regola per i task futuri.** Ipotesi: si aggiunge a `.claude/rules/backend.md` che gli endpoint amministrativi stanno sul router `/admin` e i loro casi d'uso ricevono un `Admin`, e che esiste il codice 429.
11. **Quanti amministratori.** Il PRD parla al singolare. Ipotesi: il comando può crearne più di uno, senza altro codice.
12. **Dettagli della pagina.** Font: il disegno usa Inter; ipotesi: `Inter` se è installato, altrimenti quello di sistema, senza scaricare nulla (in alternativa `@fontsource-variable/inter`). Testo del pulsante: ipotesi `#1F1E1D`, contrasto 5,3:1 sullo sfondo `#D97757`; il bianco si ferma a 3,1:1, sotto il minimo di 4,5:1. Messaggi di errore: ipotesi «Nome utente o password non corretti.», «Troppi tentativi. Riprova tra 15 minuti.», «Il servizio non è disponibile. Riprova più tardi.»
