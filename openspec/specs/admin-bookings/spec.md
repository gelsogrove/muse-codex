# admin-bookings Specification

## Purpose
Permettere all'amministratore di vedere le prenotazioni di un giorno, sapere che cosa è stato pagato, prenotare per chi chiama il museo e cancellare una prenotazione.
## Requirements
### Requirement: Prenotazioni di un giorno
Il backend MUST restituire con `GET /admin/bookings?day=` le prenotazioni del giorno, in ordine di ora, ognuna con numero, ora, nome del referente, persone, guida, lingua della visita e totale. Le prenotazioni cancellate MUST venire dopo le altre, con `cancelled` uguale a `true`; le altre MUST NOT avere il campo. MUST NOT contenere telefono, email, tariffe o codice.

#### Scenario: giorno con prenotazioni
- **WHEN** arriva la richiesta per un giorno con prenotazioni, anche se passato
- **THEN** la risposta è 200 con le sole prenotazioni di quel giorno

#### Scenario: prenotazione cancellata
- **WHEN** una prenotazione delle 10:00 è cancellata e ce n'è una confermata alle 15:00
- **THEN** quella delle 15:00 viene prima, e quella cancellata è l'ultima, con `cancelled: true`

#### Scenario: giorno non valido
- **WHEN** il giorno manca o non esiste, come `2027-02-30`
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Dettaglio e pagamento
Il backend MUST restituire con `GET /admin/bookings/{id}` la visita, il referente, il codice e il pagamento: i biglietti per tariffa, la quota guida se c'è una guida, il totale, lo stato «pagato» e la data. I prezzi MUST essere quelli fissati nella prenotazione, e la somma delle voci MUST essere uguale al totale.

#### Scenario: prezzi cambiati dopo
- **WHEN** l'amministratore cambia i prezzi e poi apre una prenotazione già fatta
- **THEN** il pagamento mostra i prezzi di quando è stata fatta

#### Scenario: data non registrata
- **WHEN** la prenotazione è stata fatta prima che il sistema salvasse la data del pagamento
- **THEN** la data è `null` e la schermata dice «Data del pagamento non registrata»

#### Scenario: prenotazione che non esiste
- **WHEN** nessuna prenotazione ha quel numero
- **THEN** la risposta è 404 con codice `BOOKING_NOT_FOUND`

#### Scenario: prenotazione cancellata
- **WHEN** l'amministratore apre una prenotazione cancellata
- **THEN** la risposta è 200 con gli stessi dati e `cancelled: true`

### Requirement: Cancellazione di una prenotazione
L'amministratore MUST poter cancellare una prenotazione con `PUT /admin/bookings/{id}/status` e `status` uguale a `cancelled`, se la visita non è ancora cominciata all'ora del museo. La cancellazione MUST liberare la guida e i posti dello slot, MUST NOT cambiare il codice né il pagamento, e MUST NOT mandare email. Una prenotazione cancellata MUST NOT potersi ripristinare. Il backend MUST scrivere nel log il numero della prenotazione cancellata e il nome utente dell'amministratore, senza dati del referente.

#### Scenario: prenotazione cancellata
- **WHEN** arriva la richiesta per una prenotazione confermata di una visita non ancora cominciata
- **THEN** la risposta è 204, e la sua guida e i suoi posti tornano liberi in quello slot

#### Scenario: richiesta ripetuta
- **WHEN** arriva la stessa richiesta per una prenotazione già cancellata
- **THEN** la risposta è 204 e non cambia niente

#### Scenario: visita già cominciata
- **WHEN** la visita è cominciata, anche da un solo minuto, o è di un giorno passato
- **THEN** la risposta è 409 con codice `VISIT_ALREADY_STARTED` e la prenotazione resta confermata

#### Scenario: altro stato
- **WHEN** `status` manca o ha un altro valore, come `confirmed`
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: prenotazione che non esiste
- **WHEN** nessuna prenotazione ha quel numero
- **THEN** la risposta è 404 con codice `BOOKING_NOT_FOUND`

### Requirement: Scelte per una nuova prenotazione
Il backend MUST restituire con `GET /admin/booking-options?day=` gli slot del giorno non ancora cominciati, con le guide libere (nome, cognome e lingua) e i posti rimasti, le sei tariffe, compresa quella delle scuole, e i limiti del gruppo. MUST NOT valere il limite dei tre mesi.

#### Scenario: giorno oltre i tre mesi
- **WHEN** si chiede un giorno di apertura oltre i tre mesi
- **THEN** la risposta è 200 con i suoi slot

#### Scenario: giorno passato o chiuso
- **WHEN** si chiede un giorno passato o di chiusura
- **THEN** la risposta è 200 senza slot

### Requirement: Creazione di una prenotazione
L'amministratore MUST poter creare con `POST /admin/bookings` una prenotazione confermata e pagata. MUST valere le regole di `visitor-booking`, compresi `requestId` e totale, con queste differenze: nessun limite di tre mesi, tutte le tariffe fino a 999 persone ciascuna, email del referente facoltativa, possibilità di confermare un gruppo fuori dai limiti, che si controllano dopo lo slot e i posti, e risposta con il solo numero della prenotazione. La lingua della pagina non conta: l'email parte in italiano.

#### Scenario: prenotazione creata
- **WHEN** arriva una richiesta valida
- **THEN** la risposta è 201 con il numero della prenotazione

#### Scenario: richiesta ripetuta
- **WHEN** la stessa richiesta arriva di nuovo
- **THEN** la risposta è 200 con lo stesso numero, e non c'è una seconda prenotazione

#### Scenario: senza email
- **WHEN** l'email del referente è vuota
- **THEN** la prenotazione è salvata e non parte nessuna email

#### Scenario: nessuna eccezione su slot e guida
- **WHEN** il giorno è passato o chiuso, l'ora non è un inizio, la visita è già cominciata, oppure la guida non è libera o il limite di visite contemporanee è raggiunto
- **THEN** la risposta è 409, con codice `SLOT_NOT_AVAILABLE` o `GUIDE_NOT_AVAILABLE`, anche con la conferma

### Requirement: Conferma di un gruppo fuori dai limiti
Un gruppo sopra il massimo, o sotto il minimo se prende la guida, MUST essere accettato solo con `confirmed` uguale a `true`. I posti MUST essere controllati prima dei limiti del gruppo, così non si chiede di confermare un gruppo che non ci sta. La capienza, in `slot-capacity`, MUST NOT avere eccezioni.

#### Scenario: senza conferma
- **WHEN** il massimo è 16 e arriva un gruppo di 20 persone senza `confirmed`, o con un valore diverso da `true`
- **THEN** la risposta è 400 con codice `GROUP_SIZE_OUT_OF_LIMITS` e non si salva niente

#### Scenario: con la conferma
- **WHEN** lo stesso gruppo arriva con `confirmed: true` e nello slot c'è posto
- **THEN** la risposta è 201

#### Scenario: gruppo di 0 persone
- **WHEN** il gruppo è di 0 persone, anche con la conferma
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Prenotazioni riservate all'amministratore
I cinque endpoint MUST rispondere solo a un amministratore, come dice `admin-access`, e MUST essere descritti nella documentazione Swagger. Dati del referente, tariffe e codice MUST NOT comparire nei log.

#### Scenario: nessuna sessione
- **WHEN** arriva una richiesta a uno dei cinque endpoint senza una sessione valida
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED` e non si legge né si salva niente

#### Scenario: utente che non è amministratore
- **WHEN** la richiesta arriva con la sessione di un utente con un altro ruolo
- **THEN** la risposta è 403 con codice `FORBIDDEN`

### Requirement: Schermata «Prenotazioni»
Il frontend MUST mostrare all'amministratore, in italiano, le prenotazioni di un giorno, aprendosi su oggi, e MUST permettergli di cambiare giorno con le frecce, con la data o con «Oggi».

#### Scenario: elenco
- **WHEN** l'amministratore apre un giorno con prenotazioni
- **THEN** vede quante persone arrivano a ogni ora e una riga per prenotazione, con ora, referente, persone, guida o «Senza guida» e totale

#### Scenario: nessuna prenotazione
- **WHEN** il giorno non ha prenotazioni
- **THEN** la schermata lo dice

#### Scenario: prenotazione aperta
- **WHEN** l'amministratore preme «Apri»
- **THEN** vede visita, codice, referente e pagamento, e può tornare all'elenco dello stesso giorno

#### Scenario: PDF
- **WHEN** l'amministratore preme «Scarica il PDF con il QR code»
- **THEN** scarica il PDF di `booking-confirmation`, sempre in italiano, con il numero della prenotazione nel nome del file

#### Scenario: cancellazione
- **WHEN** l'amministratore preme «Cancella prenotazione» e risponde «Sì» alla domanda, anche con un doppio clic
- **THEN** parte una sola richiesta, e la schermata dice che la prenotazione è cancellata e che il gruppo va avvisato, perché non parte nessuna email

#### Scenario: cancellazione rifiutata
- **WHEN** l'amministratore risponde «No», oppure il server risponde che la visita è già cominciata
- **THEN** la prenotazione resta com'è, e nel secondo caso la schermata lo dice

#### Scenario: esito sconosciuto della cancellazione
- **WHEN** l'API non risponde o risponde con un errore interno mentre si cancella
- **THEN** la schermata rilegge la prenotazione: se risulta cancellata lo dice, altrimenti dice che non sa se è stata cancellata e chiede di riprovare

#### Scenario: prenotazione cancellata nell'elenco
- **WHEN** il giorno ha una prenotazione cancellata
- **THEN** la sua riga è in fondo, in grigio, con la scritta «Cancellata», e non conta nelle persone di ogni ora né nel riepilogo del giorno

#### Scenario: prenotazione cancellata aperta
- **WHEN** l'amministratore apre una prenotazione cancellata
- **THEN** vede la scritta «Cancellata» e il pagamento, senza i pulsanti per il PDF e per cancellare

#### Scenario: visita di un giorno passato
- **WHEN** l'amministratore apre una prenotazione di un giorno passato
- **THEN** il pulsante «Cancella prenotazione» non c'è

### Requirement: Schermata «Nuova prenotazione»
Il frontend MUST far scegliere giorno, orario, guida, referente e persone per tariffa, e MUST mostrare il totale. Il giorno proposto MUST essere quello dell'elenco, o oggi se è passato, e «Senza guida» MUST essere già selezionato.

#### Scenario: prenotazione salvata
- **WHEN** l'amministratore preme «Salva prenotazione» con dati validi, anche con un doppio clic
- **THEN** si salva una sola prenotazione, che si apre con la conferma e dice se il QR code parte per email o va dato al gruppo

#### Scenario: gruppo fuori dai limiti
- **WHEN** il gruppo è fuori dai limiti
- **THEN** la schermata chiede se salvare lo stesso, e con «No» non salva niente

#### Scenario: scelta non più disponibile
- **WHEN** il server rifiuta l'orario o la guida
- **THEN** la schermata lo dice vicino al campo, rilegge gli orari e conserva persone e referente

#### Scenario: totale cambiato
- **WHEN** i prezzi sono cambiati prima del salvataggio
- **THEN** la schermata mostra il totale nuovo e chiede di salvare di nuovo

#### Scenario: esito sconosciuto
- **WHEN** l'API non risponde o risponde con un errore interno mentre si salva
- **THEN** la schermata dice che non sa se la prenotazione è stata salvata, e un nuovo invio non ne fa due

#### Scenario: uscita con dati inseriti
- **WHEN** l'amministratore torna all'elenco dopo aver scritto qualcosa senza salvare
- **THEN** il browser chiede conferma
