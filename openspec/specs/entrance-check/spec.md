# entrance-check Specification

## Purpose
Dire all'operatore all'ingresso se il gruppo di un codice può entrare, e registrare l'ingresso una volta sola. Chi può usare questi endpoint è descritto in `operator-access`; l'amministratore vede chi è entrato nel suo elenco (`admin-bookings`).
## Requirements
### Requirement: Codice letto all'ingresso
Il backend MUST accettare il codice della prenotazione come viene scritto a mano o letto dal QR code: in maiuscolo o minuscolo, con o senza trattini e spazi, con O al posto di 0 e con I o L al posto di 1. Il codice MUST viaggiare solo nel corpo della richiesta, in `code`.

#### Scenario: codice scritto a mano
- **WHEN** arriva `7k3m 9qxt 2bfw`, oppure `7K3M9QXT2BFW`
- **THEN** vale come `7K3M-9QXT-2BFW`

#### Scenario: lettere scambiate
- **WHEN** nel codice c'è una O al posto di uno 0, oppure una I o una L al posto di un 1
- **THEN** il codice vale come quello giusto

#### Scenario: testo che non è un codice
- **WHEN** `code` manca, non è un testo, oppure non ha la forma di un codice
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Verifica dell'ingresso
`POST /operator/entrance-checks` MUST dire se il gruppo del codice può entrare adesso, all'ora del museo, e MUST NOT cambiare niente. Un gruppo MUST poter entrare da 30 minuti prima dell'inizio della visita fino al suo ultimo minuto. Il backend MUST controllare in quest'ordine e fermarsi al primo motivo: codice che non esiste, prenotazione cancellata, codice già usato, altro giorno, altro orario.

#### Scenario: gruppo che può entrare
- **WHEN** arriva il codice di una prenotazione confermata di oggi, nell'orario in cui si entra
- **THEN** la risposta è 200 con ora di inizio, nome del referente, numero di persone e nome e cognome della guida, oppure nessuna guida

#### Scenario: mezz'ora prima
- **WHEN** la visita è alle 10:00
- **THEN** il gruppo entra alle 9:30 e non alle 9:29

#### Scenario: fine della visita
- **WHEN** la visita è alle 10:00
- **THEN** il gruppo entra alle 10:59 e non alle 11:00

#### Scenario: altro orario
- **WHEN** arriva alle 10:00 il codice di una visita delle 15:00 dello stesso giorno, oppure quello di una visita già terminata
- **THEN** la risposta è 409 con codice `ENTRANCE_OTHER_TIME`, e con il giorno e l'ora della prenotazione

#### Scenario: altro giorno
- **WHEN** arriva il codice di una prenotazione di un altro giorno
- **THEN** la risposta è 409 con codice `ENTRANCE_OTHER_DAY`, e con il giorno e l'ora della prenotazione

#### Scenario: prenotazione cancellata
- **WHEN** arriva il codice di una prenotazione cancellata
- **THEN** la risposta è 409 con codice `BOOKING_CANCELLED`

#### Scenario: codice già usato
- **WHEN** arriva il codice di un gruppo già entrato
- **THEN** la risposta è 409 con codice `ALREADY_ENTERED`, e con il giorno e l'ora dell'ingresso

#### Scenario: codice che non esiste
- **WHEN** arriva un codice ben formato che nessuna prenotazione ha
- **THEN** la risposta è 404 con codice `BOOKING_NOT_FOUND`

### Requirement: Registrazione dell'ingresso
`POST /operator/entrances` MUST registrare l'ingresso del gruppo del codice con l'ora in cui avviene, dopo aver ripetuto tutti i controlli della verifica. Lo stesso codice MUST consentire un solo ingresso, anche con due richieste che arrivano insieme.

#### Scenario: ingresso registrato
- **WHEN** arriva il codice di un gruppo che può entrare
- **THEN** la risposta è 204, e da quel momento il codice risulta già usato

#### Scenario: due registrazioni insieme
- **WHEN** due richieste con lo stesso codice arrivano nello stesso momento
- **THEN** una sola risponde 204; l'altra risponde 409 con codice `ALREADY_ENTERED`

#### Scenario: registrazione rifiutata
- **WHEN** il gruppo non può entrare
- **THEN** la risposta è la stessa della verifica, con lo stesso motivo, e niente viene registrato

#### Scenario: prenotazione spostata dopo l'ingresso
- **WHEN** l'amministratore sposta a un altro giorno la prenotazione di un gruppo già entrato
- **THEN** l'ingresso resta registrato: il codice risulta già usato anche nel giorno nuovo, e l'elenco dell'amministratore dice «entrato»

#### Scenario: prenotazione cambiata nel frattempo
- **WHEN** l'amministratore cancella o sposta la prenotazione mentre l'operatore registra l'ingresso
- **THEN** l'ingresso non viene registrato su una prenotazione cancellata o di un altro orario

### Requirement: Riservatezza del codice e del visitatore
Il codice, che vale come un biglietto, MUST NOT comparire nei log né negli indirizzi. Un rifiuto MUST NOT contenere il nome del referente né altri dati del visitatore. L'operatore MUST NOT ricevere le tariffe dei partecipanti: riceve solo il numero di persone. Il backend MUST scrivere nel log, a ingresso registrato, il numero della prenotazione e il nome utente dell'operatore, e, per il rifiuto di un codice a un operatore riconosciuto, il motivo e il suo nome utente.

#### Scenario: log di un ingresso
- **WHEN** un ingresso viene registrato
- **THEN** il log riporta il numero della prenotazione e il nome utente dell'operatore, senza il codice e senza il nome del referente

#### Scenario: log di un rifiuto
- **WHEN** a un operatore è rifiutata una verifica o una registrazione di un codice: prenotazione cancellata, codice già usato, altro giorno, altro orario, codice non riconosciuto
- **THEN** il log riporta il motivo e il suo nome utente, senza il codice e senza i dati del visitatore

#### Scenario: log di un errore del database
- **WHEN** la richiesta fallisce per un errore del database
- **THEN** il log riporta l'errore, senza il codice e senza i dati del visitatore

#### Scenario: log di un testo che non è un codice
- **WHEN** arriva un testo che non ha la forma di un codice
- **THEN** la risposta è 400 e nel log non viene scritto niente

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compaiono i due endpoint, con tutti i loro codici di risposta

### Requirement: Schermate dell'ingresso
Il frontend MUST mostrare all'operatore, in `/ingresso`, in italiano e sotto «Area dell'operatore», una schermata alla volta: la scansione, il codice a mano, l'esito. La verifica e la registrazione MUST essere due passi. Le schermate MUST potersi usare su uno schermo largo 375 px senza scorrimento orizzontale. Il codice MUST NOT comparire nell'indirizzo della pagina né restare salvato nel browser.

#### Scenario: scansione
- **WHEN** l'operatore è entrato
- **THEN** vede «Scansiona il biglietto» con l'immagine della fotocamera, «Inquadra il QR code del visitatore» e il pulsante «Inserisci il codice a mano»

#### Scenario: QR code letto
- **WHEN** la fotocamera inquadra un QR code
- **THEN** la fotocamera si spegne e parte la verifica di ciò che il QR code contiene, senza mostrarlo a video

#### Scenario: fotocamera non disponibile
- **WHEN** il permesso è negato, la fotocamera non c'è, il browser non la concede, oppure la fotocamera si interrompe da sola
- **THEN** la schermata dice che la fotocamera non è disponibile, e il codice a mano resta utilizzabile

#### Scenario: fotocamera spenta
- **WHEN** l'operatore cambia schermata o preme «Esci»
- **THEN** la fotocamera si spegne subito, e non parte nessuna verifica

#### Scenario: codice a mano
- **WHEN** l'operatore preme «Inserisci il codice a mano»
- **THEN** vede il campo «Codice della prenotazione», con i pulsanti «Verifica» e «Torna alla scansione»; con il campo vuoto «Verifica» dice «Scrivi il codice.»

#### Scenario: può entrare
- **WHEN** la verifica riesce
- **THEN** vede «Può entrare» con referente, persone, orario e guida, oppure «Senza guida», e i pulsanti «Registra ingresso» e «Annulla»

#### Scenario: ingresso registrato
- **WHEN** l'operatore preme «Registra ingresso» e la registrazione riesce
- **THEN** vede «Ingresso registrato» e il pulsante «Scansiona un altro»; due tocchi ravvicinati mandano una sola richiesta

#### Scenario: non può entrare
- **WHEN** la verifica o la registrazione è rifiutata
- **THEN** vede «Non può entrare» con il motivo: codice non riconosciuto, prenotazione cancellata, codice già usato con l'ora dell'ingresso, prenotazione di un altro giorno o di un altro orario con il giorno e l'ora giusti; e il pulsante «Scansiona un altro»

#### Scenario: verifica senza risposta
- **WHEN** l'API non risponde alla verifica
- **THEN** la schermata dice che il servizio non è disponibile, con i pulsanti «Riprova» e «Scansiona un altro»

#### Scenario: registrazione senza risposta
- **WHEN** l'API non risponde alla registrazione
- **THEN** la schermata dice che non si sa se l'ingresso è stato registrato, e di premere di nuovo «Registra ingresso»

#### Scenario: sessione scaduta
- **WHEN** il server risponde che la sessione non è più valida
- **THEN** la schermata dice che la sessione è scaduta e di ricaricare la pagina
