# confirmation-email Specification

## Purpose
Mandare al referente il PDF con il QR code per email, senza che la prenotazione dipenda dall'email.
## Requirements
### Requirement: Invio dell'email di conferma
Il backend MUST mandare al massimo una email al referente per ogni prenotazione nuova, se il servizio di posta è configurato e i limiti di invio lo consentono, dopo averla salvata e senza farne attendere l'invio a chi prenota. Se l'amministratore non scrive l'email del referente MUST NOT partire niente. Quando l'amministratore modifica o cancella una prenotazione MUST NOT partire email.

#### Scenario: prenotazione nuova
- **WHEN** una prenotazione con un'email viene salvata
- **THEN** parte un'email a quel solo indirizzo

#### Scenario: richiesta ripetuta o rifiutata
- **WHEN** arriva di nuovo una richiesta che ha già fatto una prenotazione, oppure la prenotazione è rifiutata
- **THEN** non parte nessuna email

#### Scenario: indirizzo che ne nasconde altri
- **WHEN** l'email del referente contiene una virgola, un altro separatore o un carattere invisibile
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Lingua dell'email
L'email e il suo allegato MUST essere nella lingua della pagina del visitatore, inviata in `pageLanguage`. Se `pageLanguage` manca MUST valere l'inglese. Per una prenotazione dell'amministratore MUST valere l'italiano.

#### Scenario: pagina in tedesco
- **WHEN** arriva una prenotazione con `pageLanguage` `de`
- **THEN** l'oggetto è «Buchung bestätigt · Museo del Codex», e testo e PDF sono in tedesco

#### Scenario: lingua della pagina non valida
- **WHEN** `pageLanguage` non è una delle cinque lingue
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Contenuto dell'email
L'email MUST essere di solo testo, con giorno, ora, guida, persone, codice e contatti del museo per modificare o annullare. MUST avere in allegato il PDF di `booking-confirmation`. MUST NOT contenere il totale, le tariffe, il nome o il telefono del referente.

#### Scenario: allegato
- **WHEN** il visitatore riceve l'email e scarica il PDF dal riepilogo nella stessa lingua
- **THEN** i due file sono identici

### Requirement: Limiti di invio
Il backend MUST mandare al massimo 5 email in 24 ore allo stesso indirizzo e 200 in tutto, contando insieme le prenotazioni dei visitatori e quelle dell'amministratore. Modi diversi di scrivere la stessa casella, come le maiuscole o ciò che segue un `+`, MUST contare come un solo indirizzo. Il conteggio sta in memoria: riparte quando l'API si riavvia.

#### Scenario: sesta email allo stesso indirizzo
- **WHEN** in 24 ore sono partite 5 email a un indirizzo e arriva un'altra prenotazione con lo stesso indirizzo
- **THEN** la prenotazione è salvata, la risposta è 201 e l'email non parte

### Requirement: Email non partita
Un'email che non parte MUST NOT cambiare la prenotazione né la risposta, e MUST NOT essere mandata di nuovo. Il log MUST riportare il motivo, senza l'indirizzo né il codice della prenotazione.

#### Scenario: servizio di posta in errore
- **WHEN** il servizio di posta rifiuta l'email o non risponde
- **THEN** la prenotazione resta valida e il riepilogo compare lo stesso

#### Scenario: servizio di posta non configurato
- **WHEN** l'API parte senza `SMTP_HOST`
- **THEN** le prenotazioni funzionano e non parte nessuna email

#### Scenario: servizio di posta configurato a metà
- **WHEN** c'è `SMTP_HOST` ma la porta o il mittente non è valido, oppure c'è solo uno tra utente e password
- **THEN** l'API non parte e dice quale variabile correggere
