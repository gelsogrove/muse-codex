# admin-bookings Specification

## Purpose
Permettere all'amministratore di vedere le prenotazioni di un giorno, sapere che cosa è stato pagato, prenotare per chi chiama il museo, e modificare o cancellare una prenotazione.
## Requirements
### Requirement: Prenotazioni di un giorno
Il backend MUST restituire con `GET /admin/bookings?day=` le prenotazioni del giorno, in ordine di ora, ognuna con numero, ora, nome del referente, persone, guida, lingua della visita e totale. Le prenotazioni cancellate MUST venire dopo le altre, con `cancelled` uguale a `true`; le altre MUST NOT avere il campo. Le prenotazioni dei gruppi già entrati MUST avere `entered` uguale a `true`; le altre MUST NOT avere il campo. MUST NOT contenere telefono, email, tariffe o codice.

#### Scenario: giorno con prenotazioni
- **WHEN** arriva la richiesta per un giorno con prenotazioni, anche se passato
- **THEN** la risposta è 200 con le sole prenotazioni di quel giorno

#### Scenario: prenotazione cancellata
- **WHEN** una prenotazione delle 10:00 è cancellata e ce n'è una confermata alle 15:00
- **THEN** quella delle 15:00 viene prima, e quella cancellata è l'ultima, con `cancelled: true`

#### Scenario: gruppo entrato
- **WHEN** l'operatore ha registrato l'ingresso del gruppo di una prenotazione del giorno
- **THEN** quella prenotazione ha `entered: true`, e le altre non hanno il campo

#### Scenario: giorno non valido
- **WHEN** il giorno manca o non esiste, come `2027-02-30`
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Dettaglio e pagamento
Il backend MUST restituire con `GET /admin/bookings/{id}` la visita, il referente, il codice e il pagamento: i biglietti per tariffa, la quota guida se c'è una guida, il totale, lo stato «pagato» e la data. I prezzi MUST essere quelli fissati nella prenotazione, e la somma delle voci MUST essere uguale al totale. Della guida MUST dare anche il numero, perché due guide possono avere lo stesso nome.

#### Scenario: prezzi cambiati dopo
- **WHEN** l'amministratore cambia i prezzi e poi apre una prenotazione già fatta
- **THEN** il pagamento mostra i prezzi di quando è stata fatta

#### Scenario: dati del referente eliminati
- **WHEN** la visita è passata da più di 12 mesi e i dati del referente sono stati eliminati (`personal-data-retention`)
- **THEN** nome, email e telefono del referente sono vuoti, e la schermata intitola il dettaglio «Prenotazione» e scrive nel riquadro del referente «Dati»: «Eliminati 12 mesi dopo la visita»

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

### Requirement: Modifica di una prenotazione
L'amministratore MUST poter cambiare con `PUT /admin/bookings/{id}` giorno, orario, guida con la lingua, partecipanti e referente di una prenotazione non cancellata. Il totale MUST essere ricalcolato con i prezzi fissati nella prenotazione, anche quando si aggiunge una tariffa o la guida, e confrontato con quello mandato. Codice, pagamento e data del pagamento MUST NOT cambiare, e MUST NOT partire email. Il backend MUST scrivere nel log il numero della prenotazione modificata, il nome utente dell'amministratore e il totale di prima e di dopo, senza dati del referente.

Se giorno, orario, guida, lingua e partecipanti restano quelli salvati, la modifica MUST essere salvata senza altri controlli sulla visita. Altrimenti MUST valere le regole della creazione, senza il limite dei tre mesi e senza contare la prenotazione contro sé stessa per posti, guida e visite contemporanee. Se due modifiche arrivano insieme MUST valere l'ultima.

#### Scenario: guida tolta
- **WHEN** l'amministratore toglie la guida a una prenotazione di 4 persone fatta con la quota guida a 5 euro, mentre la quota attuale è 6
- **THEN** la risposta è 204, e il totale scende di 20 euro

#### Scenario: solo il referente
- **WHEN** cambia solo il telefono, e intanto lo slot è diventato pieno, la guida non è più disponibile o la visita è passata
- **THEN** la risposta è 204

#### Scenario: visita passata spostata
- **WHEN** una prenotazione di un giorno passato viene spostata a uno slot futuro con posti
- **THEN** la risposta è 204; se invece resta nel suo giorno cambiando le persone, la risposta è 409 con codice `SLOT_NOT_AVAILABLE`

#### Scenario: gruppo che cresce
- **WHEN** la capienza è 50 e un gruppo di 40 persone, solo nello slot, passa a 45 con la conferma
- **THEN** la risposta è 204; a 64 la risposta è 409 con codice `NOT_ENOUGH_SEATS`, anche con la conferma

#### Scenario: gruppo fuori dai limiti
- **WHEN** il gruppo modificato supera il massimo, o è sotto il minimo con la guida, senza `confirmed` uguale a `true`
- **THEN** la risposta è 400 con codice `GROUP_SIZE_OUT_OF_LIMITS` e non cambia niente

#### Scenario: totale diverso
- **WHEN** il totale mandato non è quello ricalcolato con i prezzi fissati
- **THEN** la risposta è 409 con codice `TOTAL_CHANGED`

#### Scenario: prenotazione cancellata o inesistente
- **WHEN** la prenotazione è cancellata, oppure nessuna ha quel numero
- **THEN** la risposta è 409 con codice `BOOKING_CANCELLED` nel primo caso, 404 con codice `BOOKING_NOT_FOUND` nel secondo

### Requirement: Scelte per una nuova prenotazione
Il backend MUST restituire con `GET /admin/booking-options?day=` gli slot del giorno non ancora cominciati, con le guide libere (nome, cognome e lingua) e i posti rimasti, le sei tariffe, compresa quella delle scuole, e i limiti del gruppo. MUST NOT valere il limite dei tre mesi.

#### Scenario: giorno oltre i tre mesi
- **WHEN** si chiede un giorno di apertura oltre i tre mesi
- **THEN** la risposta è 200 con i suoi slot

#### Scenario: giorno passato o chiuso
- **WHEN** si chiede un giorno passato o di chiusura
- **THEN** la risposta è 200 senza slot

### Requirement: Scelte per modificare una prenotazione
Con il parametro facoltativo `booking`, `GET /admin/booking-options?day=&booking=` MUST contare i posti, le guide libere e le visite contemporanee come se quella prenotazione non ci fosse, e MUST dare le tariffe con i prezzi fissati in quella prenotazione al posto di quelli attuali. Senza il parametro la risposta MUST restare quella di una nuova prenotazione.

#### Scenario: prenotazione che occupa lo slot
- **WHEN** la capienza è 50, la prenotazione 41 ha 40 persone alle 10:00 e si chiedono le scelte del suo giorno con `booking=41`
- **THEN** le 10:00 hanno 50 posti, e la sua guida è tra quelle libere

#### Scenario: prezzi cambiati dopo
- **WHEN** l'amministratore ha cambiato i prezzi dopo la prenotazione 41 e chiede le scelte con `booking=41`
- **THEN** le tariffe hanno i prezzi di quando la prenotazione è stata fatta, anche per un giorno passato, che non ha slot

#### Scenario: prenotazione non valida
- **WHEN** `booking` non è un numero valido, oppure nessuna prenotazione ha quel numero
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` nel primo caso, 404 con codice `BOOKING_NOT_FOUND` nel secondo

### Requirement: Creazione di una prenotazione
L'amministratore MUST poter creare con `POST /admin/bookings` una prenotazione confermata e pagata. MUST valere le regole di `visitor-booking`, compresi `requestId` e totale, con queste differenze: nessun limite di tre mesi, tutte le tariffe fino a 999 persone ciascuna, email del referente facoltativa, possibilità di confermare un gruppo fuori dai limiti, che si controllano dopo lo slot e i posti, e risposta con il solo numero della prenotazione, anche quando una richiesta ripetuta trova una prenotazione cancellata. La lingua della pagina non conta: l'email parte in italiano.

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
I sei endpoint MUST rispondere solo a un amministratore, come dice `admin-access`, e MUST essere descritti nella documentazione Swagger. Dati del referente, tariffe e codice MUST NOT comparire nei log.

#### Scenario: nessuna sessione
- **WHEN** arriva una richiesta a uno dei sei endpoint senza una sessione valida
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED` e non si legge né si salva niente

#### Scenario: utente che non è amministratore
- **WHEN** la richiesta arriva con la sessione di un utente con un altro ruolo
- **THEN** la risposta è 403 con codice `FORBIDDEN`

### Requirement: Schermata «Prenotazioni»
Il frontend MUST mostrare all'amministratore, in italiano, le prenotazioni di un giorno, aprendosi su oggi, e MUST permettergli di cambiare giorno con le frecce, con la data o con «Oggi».

#### Scenario: elenco
- **WHEN** l'amministratore apre un giorno con prenotazioni
- **THEN** vede quante persone arrivano a ogni ora e una riga per prenotazione, con ora, referente, persone, guida o «Senza guida», totale e ingresso

#### Scenario: referente con i dati eliminati
- **WHEN** nell'elenco c'è una prenotazione a cui sono stati tolti i dati del referente
- **THEN** al posto del nome c'è «Dati eliminati», e il pulsante «Apri» dice che apre la prenotazione con i dati eliminati di quell'ora

#### Scenario: colonna «Ingresso»
- **WHEN** nell'elenco ci sono un gruppo non ancora entrato, uno entrato e una prenotazione cancellata
- **THEN** la colonna «Ingresso» dice «da fare» per il primo ed «entrato» per il secondo; per la prenotazione cancellata dice «—», oppure «entrato» se il gruppo era entrato prima della cancellazione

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
- **THEN** vede la scritta «Cancellata» e il pagamento, senza i pulsanti per il PDF, per modificare e per cancellare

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

### Requirement: Schermata «Modifica prenotazione»
Il frontend MUST far modificare una prenotazione non cancellata con lo stesso modulo della nuova prenotazione, già compilato, aperto da «Modifica» nel dettaglio. MUST mostrare il totale precedente, il nuovo totale e la differenza, e MUST dire che la differenza non viene incassata né rimborsata, che non parte nessuna email e che il QR code resta lo stesso.

#### Scenario: modifica salvata
- **WHEN** l'amministratore cambia orario e persone, toglie la guida e preme «Salva modifiche», anche con un doppio clic
- **THEN** parte una sola richiesta, e la prenotazione si riapre aggiornata, con lo stesso codice e il messaggio che le modifiche sono salvate

#### Scenario: giorno spostato
- **WHEN** l'amministratore sposta la prenotazione a un altro giorno e poi torna all'elenco
- **THEN** l'elenco si apre sul giorno nuovo

#### Scenario: orario o guida non più offerti
- **WHEN** l'orario della prenotazione è passato o pieno, o la sua guida non è più libera
- **THEN** nel giorno della prenotazione l'orario resta scelto, anche se pieno; la guida resta finché orario e persone sono quelli salvati: cambiando orario torna a «Senza guida», cambiando le persone il modulo dice che non è più libera

#### Scenario: prenotazione cancellata nel frattempo
- **WHEN** il server risponde che la prenotazione è cancellata
- **THEN** il modulo dice che non si può più modificare

#### Scenario: esito sconosciuto
- **WHEN** l'API non risponde o risponde con un errore interno mentre si salva
- **THEN** il modulo dice che non sa se le modifiche sono state salvate e chiede di premere di nuovo «Salva modifiche»

#### Scenario: uscita con modifiche
- **WHEN** l'amministratore torna alla prenotazione dopo aver cambiato qualcosa senza salvare
- **THEN** il browser chiede conferma
