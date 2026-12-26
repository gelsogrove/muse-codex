# guide-management Specification

## Purpose
Tenere le guide del museo, le lingue che parlano e quando sono disponibili. Chi prenota può scegliere una guida libera; le visite non si riassegnano ancora quando una guida si ferma.
## Requirements
### Requirement: Elenco delle guide
Il backend MUST restituire con `GET /admin/guides` tutte le guide, comprese quelle disattivate, ognuna con nome, cognome, telefono, email, lingue, stato, disponibilità e assenze. Le guide attive MUST venire prima, e a parità di stato MUST essere in ordine di cognome e nome.

#### Scenario: nessuna guida
- **WHEN** non è stata creata nessuna guida e arriva `GET /admin/guides`
- **THEN** la risposta è 200 con un elenco vuoto

#### Scenario: guide attive e disattivate
- **WHEN** ci sono Maria Rossi e Luca Toscano, attivi, e Anna Pugliese, disattivata
- **THEN** l'elenco è Rossi, Toscano, Pugliese, e ogni guida ha tutti i suoi dati

### Requirement: Creazione e modifica di una guida
L'amministratore MUST poter creare una guida con `POST /admin/guides` e sostituirne i dati con `PUT /admin/guides/{id}`. Una guida nuova MUST essere attiva. La modifica MUST NOT cambiare lo stato della guida.

#### Scenario: guida nuova
- **WHEN** l'amministratore crea una guida con dati validi
- **THEN** la risposta è 201, e la guida compare nell'elenco come attiva, anche dopo un riavvio

#### Scenario: stesso nome
- **WHEN** l'amministratore crea una guida con il nome e il cognome di un'altra
- **THEN** la risposta è 201 e nell'elenco ci sono due guide distinte

#### Scenario: dati modificati
- **WHEN** l'amministratore cambia telefono e lingue di una guida disattivata
- **THEN** la risposta è 204, l'elenco ha i dati nuovi e la guida resta disattivata

#### Scenario: guida che non esiste
- **WHEN** arriva una modifica per una guida che non esiste
- **THEN** la risposta è 404 con codice `GUIDE_NOT_FOUND`

### Requirement: Dati di una guida
Una guida MUST avere nome, cognome e almeno una lingua tra italiano, inglese, spagnolo, francese e tedesco. Telefono ed email MUST poter essere vuoti; se ci sono, MUST avere una forma valida. Il backend MUST rifiutare per intero una richiesta non valida.

#### Scenario: nome mancante
- **WHEN** nome o cognome manca, è vuoto, è fatto di soli spazi o supera 100 caratteri
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: lingue non valide
- **WHEN** l'elenco delle lingue è vuoto, contiene una lingua fuori dalle cinque o ne ripete una
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: telefono ed email vuoti
- **WHEN** arrivano dati validi con telefono ed email vuoti
- **THEN** la guida viene salvata

#### Scenario: telefono o email non validi
- **WHEN** il telefono non è fatto di 6-20 cifre e spazi, con almeno una cifra e un `+` facoltativo all'inizio, oppure l'email non ha un testo prima e dopo un'unica `@`, o ha caratteri non ammessi: prima della `@` si accettano solo lettere senza accenti, cifre e i segni ``. ! # $ % & ' * + / = ? ^ _ ` { | } ~ -``, dopo la `@` solo lettere latine (anche accentate), cifre, trattini e punti, mai all'inizio, alla fine o due di seguito, per un totale di 254 caratteri al massimo
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: formato non valido
- **WHEN** manca un campo, il numero della guida nell'indirizzo non è un intero positivo, oppure il corpo non è JSON
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Disponibilità della settimana
La disponibilità di una guida MUST essere un elenco di giorni della settimana e ore di inizio, che vale tutte le settimane. MUST NOT cambiare da sola quando cambiano gli inizi delle visite nel calendario.

#### Scenario: disponibilità salvata
- **WHEN** l'amministratore salva una guida disponibile il martedì alle 10:00 e la domenica alle 16:00
- **THEN** l'elenco restituisce questi due orari e nessun altro

#### Scenario: nessuna disponibilità
- **WHEN** l'amministratore salva una guida senza nessun orario
- **THEN** la guida viene salvata

#### Scenario: inizio cambiato nel calendario
- **WHEN** una guida è disponibile il martedì alle 15:00 e l'amministratore sposta quella visita alle 15:30 nel calendario
- **THEN** la guida non risulta disponibile alle 15:30 finché l'amministratore non lo indica

#### Scenario: disponibilità non valida
- **WHEN** un giorno della settimana o un'ora non esiste, oppure lo stesso giorno e la stessa ora compaiono due volte
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

### Requirement: Assenze
Una guida MUST poter avere delle assenze, ognuna con il primo e l'ultimo giorno compresi. Un'assenza MUST riguardare giorni interi.

#### Scenario: assenze salvate
- **WHEN** l'amministratore salva una guida assente il 12 gennaio 2027 e dal 1° al 14 agosto 2027
- **THEN** l'elenco restituisce le due assenze, e la disponibilità della settimana resta com'era

#### Scenario: assenza non valida
- **WHEN** un giorno non esiste, come `2027-02-30`, oppure l'ultimo giorno viene prima del primo
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

### Requirement: Disattivazione e riattivazione
L'amministratore MUST poter disattivare e riattivare una guida con `PUT /admin/guides/{id}/active`. Gli altri dati MUST restare come sono. Una guida MUST NOT essere eliminata.

#### Scenario: guida disattivata
- **WHEN** l'amministratore disattiva una guida attiva
- **THEN** la risposta è 204 e la guida resta nell'elenco come disattivata, con gli stessi dati

#### Scenario: guida riattivata
- **WHEN** l'amministratore riattiva una guida disattivata
- **THEN** la risposta è 204 e la guida è attiva, con le lingue, la disponibilità e le assenze di prima

#### Scenario: richiesta non valida
- **WHEN** `active` manca o non è un booleano
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: guida che non esiste
- **WHEN** arriva la disattivazione di una guida che non esiste
- **THEN** la risposta è 404 con codice `GUIDE_NOT_FOUND`

### Requirement: Guide riservate all'amministratore
Ogni endpoint delle guide MUST rispondere solo a un amministratore, e MUST essere descritto nella documentazione Swagger. Telefono ed email delle guide MUST NOT comparire nei log né negli indirizzi.

#### Scenario: nessuna sessione
- **WHEN** arriva una richiesta a uno dei quattro endpoint senza una sessione valida
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED` e non cambia niente

#### Scenario: richiesta rifiutata
- **WHEN** arriva una guida con un'email non valida
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`, e nel log non compare nessuno dei dati inviati

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compaiono i quattro endpoint, con tutti i loro codici di risposta

### Requirement: Schermata «Guide»
Il frontend MUST mostrare all'amministratore, in italiano, l'elenco delle guide con nome e cognome, telefono, email, lingue e stato, e MUST permettergli di aprire una guida o aggiungerne una.

#### Scenario: elenco
- **WHEN** l'amministratore apre la schermata
- **THEN** vede una riga per guida, con le sigle delle lingue, «attiva» o «disattivata» e «Modifica»

#### Scenario: nessuna guida
- **WHEN** non c'è nessuna guida
- **THEN** la schermata lo dice, e resta il pulsante «+ Nuova guida»

#### Scenario: servizio non disponibile
- **WHEN** l'API non risponde o risponde con un errore interno
- **THEN** la schermata dice che il servizio non è disponibile, senza mostrare un elenco vuoto

### Requirement: Scheda di una guida
Il frontend MUST mostrare la scheda di una guida con i suoi dati, le lingue, lo stato, la disponibilità della settimana e le assenze, e MUST salvarla con «Salva modifiche». La tabella della disponibilità MUST avere i sette giorni della settimana e tutti gli inizi dei periodi del calendario.

#### Scenario: orari della tabella
- **WHEN** il calendario ha i valori iniziali e l'amministratore apre una guida
- **THEN** la tabella ha le righe 10:00, 11:30, 15:00, 16:00 e 17:30 e le colonne da lunedì a domenica, con le caselle spuntate dove la guida è disponibile

#### Scenario: guida salvata
- **WHEN** l'amministratore cambia una lingua, una casella e un'assenza e preme «Salva modifiche»
- **THEN** torna all'elenco e vede la conferma, e riaprendo la guida trova i valori nuovi

#### Scenario: dati non validi
- **WHEN** manca un dato obbligatorio, o telefono o email non sono validi
- **THEN** un messaggio vicino al campo dice cosa manca, e i valori inseriti restano nella pagina

#### Scenario: guida disattivata e riattivata
- **WHEN** l'amministratore preme «Disattiva guida»
- **THEN** la guida è subito disattivata e al posto del pulsante c'è «Riattiva guida»

#### Scenario: salvataggio non confermato
- **WHEN** l'API non risponde mentre si salva
- **THEN** la scheda dice che il salvataggio non è confermato, e i valori inseriti restano nella pagina

#### Scenario: uso da tastiera e screen reader
- **WHEN** si arriva a una casella della tabella con la tastiera
- **THEN** la casella dice il giorno e l'ora, e se è spuntata

