---
paths:
  - "backend/**"
---

# Backend (Node.js + TypeScript + Express, architettura esagonale)

Questa regola vale per i file dentro `backend/`.

## Struttura a livelli
- `backend/src/domain/`: regole di business e tipi. Puro TypeScript, nessun import di Express, del driver PostgreSQL o di librerie HTTP.
- `backend/src/application/`: casi d'uso. Orchestrano il dominio e chiamano le porte.
- `backend/src/ports/`: interfacce che il dominio e i casi d'uso usano per parlare con l'esterno (per esempio un repository delle prenotazioni).
- `backend/src/adapters/inbound/`: adattatori in ingresso, cioè le route Express. Un adattatore è il pezzo che collega l'applicazione a qualcosa di esterno. Le route traducono una richiesta HTTP in una chiamata a un caso d'uso.
- `backend/src/adapters/outbound/`: adattatori in uscita, cioè le implementazioni delle porte, per esempio il repository PostgreSQL.
- `backend/src/shared/`: codice usato anche dal frontend, per esempio il PDF con il QR code e i testi nelle cinque lingue. Non usa Node né il browser. Per i testi valgono le regole sulle lingue di `.claude/rules/frontend.md`.

## Regola di dipendenza
- Le dipendenze vanno solo verso l'interno: `adapters/` → `application/` → `domain/`.
- Il dominio e i casi d'uso non importano mai Express, il driver del database o file dentro `adapters/`.
- Una route non chiama mai direttamente il database: passa sempre da un caso d'uso e da una porta.

## Validazione
- Ogni input (body, query, params) è validato nell'adattatore in ingresso, prima di arrivare al caso d'uso.
- Tipi TypeScript espliciti per input, output e porte. Non usare `any`.

## Database
- Le query SQL sono sempre parametrizzate. Mai concatenare l'input nelle query.
- Le modifiche allo schema passano da migrazioni, non da modifiche manuali. Sono file `backend/migrations/AAAA-MM-GG-nome.sql`, che l'API applica all'avvio. Una migrazione già unita a `main` non si modifica: se ne scrive un'altra.
- Le operazioni che toccano più tabelle usano una transazione, gestita dall'adattatore in uscita.

## Errori e risposte
- Il dominio restituisce errori propri (per esempio `BookingNotFound`). Non conosce i codici HTTP.
- È l'adattatore in ingresso a tradurli nei codici: 400 input non valido, 401 non autenticato, 403 non autorizzato, 404 non trovato, 409 conflitto, 429 troppi tentativi, 500 errore interno.
- Le risposte di errore contengono un codice stabile leggibile dalle macchine (per esempio `SLOT_FULL`) e non un testo in una lingua: la traduzione per i visitatori è compito del frontend (vedi `.claude/rules/frontend.md`).
- Il client non riceve stack trace né messaggi del database. Gli errori interni si registrano nel log.

## API e documentazione
- Ogni endpoint è documentato in Swagger. Modificare un'API significa aggiornare Swagger nello stesso lavoro.
- Non modificare un'API esistente senza autorizzazione esplicita.

## Sicurezza
- Segreti (password, chiavi API, stringhe di connessione) solo da variabili d'ambiente. Mai nel codice e mai nei test.
- Le password si salvano solo come hash.
- Gli endpoint amministrativi si registrano sul router `/admin` (`adminRouter.ts`), e i loro casi d'uso ricevono come primo parametro un `Admin`, che si ottiene solo superando il controllo del ruolo.
- Gli endpoint dell'operatore si registrano sul router `/operator` (`operatorRouter.ts`), e i loro casi d'uso ricevono come primo parametro un `Operator`, che si ottiene allo stesso modo.
- Nessun `GET` modifica dati: la protezione dalle richieste di altri siti si basa su questo.
- I permessi si controllano nei casi d'uso, non solo nelle route. Il controllo nel frontend non basta.

## Test
- I test unitari seguono `unit-testing.md`.
- Dominio e casi d'uso si sviluppano con TDD: il metodo è in `unit-testing.md`, sezione «Metodo TDD». Gli adattatori si testano dopo, con un client finto al posto del sistema esterno.
