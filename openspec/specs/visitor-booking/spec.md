# visitor-booking Specification

## Purpose
Permettere al visitatore, senza un account, di prenotare uno slot con o senza guida. I posti rimasti sono in `slot-capacity`, il riepilogo con il QR code in `booking-confirmation`, l'email in `confirmation-email`.
## Requirements
### Requirement: Slot prenotabili
Il backend MUST restituire con `GET /slots` tutti i giorni da oggi allo stesso giorno di tre mesi dopo, compreso, ognuno con gli slot che si possono prenotare. Se quel giorno non esiste, l'ultimo MUST essere la fine del mese. MUST valere la data e l'ora di Corigliano-Rossano. Gli orari di un giorno sono quelli di `visit-calendar`.

#### Scenario: ultimo giorno della finestra
- **WHEN** oggi è il 30 novembre 2026 e arriva `GET /slots`
- **THEN** la risposta è 200 e l'ultimo giorno è il 28 febbraio 2027

#### Scenario: giorno chiuso
- **WHEN** il museo è chiuso in un giorno della finestra
- **THEN** quel giorno è nell'elenco, senza slot

#### Scenario: visita già cominciata
- **WHEN** oggi sono le 10:00 e c'è uno slot alle 10:00
- **THEN** lo slot delle 10:00 di oggi non compare, quello degli altri giorni sì

#### Scenario: nessuna guida libera
- **WHEN** in uno slot non c'è nessuna guida libera
- **THEN** lo slot compare con l'elenco delle guide vuoto, e si può prenotare senza guida

### Requirement: Guide libere in uno slot
Una guida MUST risultare libera in uno slot, per una lingua, solo se è attiva, parla quella lingua, è disponibile in quel giorno della settimana e a quell'ora, non è assente e non ha già un gruppo in quello slot. Se le visite con la guida già prenotate nello slot hanno raggiunto il limite di visite contemporanee, nessuna guida MUST risultare libera. `GET /slots` MUST dare di una guida solo numero, nome e lingua, una volta per ogni lingua che parla.

#### Scenario: guida che parla due lingue
- **WHEN** Maria parla italiano e inglese ed è libera in uno slot
- **THEN** compare due volte, una per lingua, senza cognome, telefono o email

#### Scenario: guida già prenotata
- **WHEN** un gruppo ha prenotato Maria in uno slot
- **THEN** in quello slot Maria non compare più, in nessuna lingua

#### Scenario: limite di visite contemporanee raggiunto
- **WHEN** il limite è 1, nello slot c'è già una visita con la guida e un'altra guida è disponibile
- **THEN** lo slot compare senza guide

#### Scenario: visite senza guida
- **WHEN** il limite è 1 e nello slot ci sono solo prenotazioni senza guida
- **THEN** le guide disponibili compaiono

### Requirement: Tariffe per il visitatore
Il backend MUST restituire con `GET /tariffs` il prezzo del biglietto e la quota guida a persona di ogni tariffa del visitatore, in centesimi, e il minimo e il massimo di partecipanti. MUST NOT comprendere la tariffa scuole.

#### Scenario: valori iniziali
- **WHEN** nessuno ha cambiato i prezzi e arriva `GET /tariffs`
- **THEN** la risposta è 200 con intero 700, ridotto 500, ridotto ragazzi 400, bambini sotto i 7 anni 0 e persone con disabilità 0, e la quota guida è 500 per tutti, tranne 0 per i bambini sotto i 7 anni

### Requirement: Prenotazione
Il backend MUST salvare con `POST /bookings` una prenotazione confermata e pagata, con un pagamento simulato. MUST salvare le persone e i prezzi di quel momento di ogni tariffa. La guida MUST essere facoltativa, e quando c'è MUST essere accompagnata dalla lingua della visita.

#### Scenario: con la guida
- **WHEN** arriva una richiesta valida con una guida libera e una lingua che parla
- **THEN** la risposta è 201 con giorno, ora, lingua della visita, numero di persone, totale, nome della guida e codice, senza i dati del referente
- **AND** quella guida non è più libera in quello slot

#### Scenario: senza guida
- **WHEN** arriva una richiesta valida senza `guideId` e senza `language`
- **THEN** la risposta è 201, con lingua e nome della guida `null`, e nessuna guida risulta occupata

#### Scenario: prezzi cambiati dopo
- **WHEN** l'amministratore cambia i prezzi dopo una prenotazione
- **THEN** la prenotazione conserva i prezzi e il totale di quando è stata fatta

### Requirement: Dati della richiesta
Il backend MUST rifiutare per intero, con 400 e codice `INVALID_REQUEST`, una richiesta con dati mancanti o non validi. Nome, email e telefono del referente MUST essere obbligatori. I campi non previsti MUST NOT avere effetto.

#### Scenario: partecipanti non validi
- **WHEN** una quantità è negativa, decimale o non è un numero, una tariffa è sconosciuta o è quella delle scuole, oppure il gruppo è di 0 persone
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non si salva niente

#### Scenario: guida o lingua da sola
- **WHEN** c'è `guideId` senza `language`, `language` senza `guideId`, o una lingua fuori dalle cinque
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

#### Scenario: referente non valido
- **WHEN** il nome è vuoto o supera 100 caratteri, l'email manca o non è valida, oppure il telefono non è fatto di 6-20 cifre e spazi, con almeno una cifra e un `+` facoltativo all'inizio
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

#### Scenario: conferma o prezzi inviati dal client
- **WHEN** la richiesta contiene anche una conferma del gruppo, dei prezzi o uno stato
- **THEN** questi campi non cambiano niente: valgono i limiti e i prezzi del server

### Requirement: Richiesta ripetuta
Ogni richiesta MUST portare un `requestId`, un UUID v4 scelto dal client. Una richiesta con un `requestId` che ha già prodotto una prenotazione MUST NOT salvare niente: se la prenotazione non è cancellata MUST restituirla, con 200, prima di ogni altro controllo; se l'amministratore l'ha cancellata MUST rispondere 409 con codice `BOOKING_CANCELLED`.

#### Scenario: stessa richiesta più volte insieme
- **WHEN** la stessa richiesta arriva cinque volte insieme
- **THEN** una risposta è 201 e quattro sono 200, tutte con la stessa prenotazione e lo stesso codice

#### Scenario: dati cambiati, stesso `requestId`
- **WHEN** arriva di nuovo un `requestId` già usato, con altri dati, oppure quando lo slot non è più prenotabile
- **THEN** la risposta è 200 con la prenotazione già fatta, com'è adesso: se l'amministratore l'ha modificata, con i dati nuovi

#### Scenario: prenotazione cancellata nel frattempo
- **WHEN** arriva di nuovo un `requestId` la cui prenotazione è stata poi cancellata dall'amministratore
- **THEN** la risposta è 409 con codice `BOOKING_CANCELLED`, non si salva niente e non parte nessuna email; la pagina dice che la prenotazione è stata cancellata dal museo, mostra i contatti e lascia prenotare di nuovo

### Requirement: Controlli della prenotazione
Il backend MUST accettare una prenotazione solo se lo slot è prenotabile, il gruppo è nei limiti e sta nei posti rimasti, la guida chiesta è libera e il totale è giusto. Il massimo di partecipanti MUST valere per tutti, il minimo solo per chi prende la guida (la regola è in `group-size-limits`). Se più controlli falliscono, MUST rispondere con il primo in quest'ordine: giorno fuori dalla finestra, limiti del gruppo, slot, posti, guida, totale.

#### Scenario: gruppo fuori dai limiti
- **WHEN** il gruppo supera il massimo, oppure prende la guida e non raggiunge il minimo
- **THEN** la risposta è 400 con codice `GROUP_SIZE_OUT_OF_LIMITS`, senza dire se lo slot è pieno

#### Scenario: gruppo sotto il minimo senza guida
- **WHEN** il minimo è 4 e arriva un gruppo di 1 persona senza guida
- **THEN** la prenotazione è accettata

#### Scenario: slot non prenotabile
- **WHEN** il giorno è passato, è oltre i tre mesi o è chiuso, l'ora non è un inizio, oppure la visita è già cominciata
- **THEN** la risposta è 409 con codice `SLOT_NOT_AVAILABLE`

#### Scenario: guida non libera
- **WHEN** la guida chiesta non esiste o non è libera in quello slot per quella lingua
- **THEN** la risposta è 409 con codice `GUIDE_NOT_AVAILABLE`, senza dire il motivo

#### Scenario: stessa guida scelta insieme
- **WHEN** dieci visitatori prenotano insieme la stessa guida nello stesso slot
- **THEN** uno riceve 201 e nove ricevono 409 con codice `GUIDE_NOT_AVAILABLE`

### Requirement: Totale calcolato dal server
Il backend MUST calcolare il totale con i prezzi di quel momento: i biglietti e, solo con la guida, la quota guida di ogni persona tranne i bambini sotto i 7 anni. Il totale inviato dal client MUST servire solo per il confronto.

#### Scenario: totale con e senza guida
- **WHEN** con i prezzi iniziali prenotano 2 interi, 1 bambino sotto i 7 anni e 1 persona con disabilità
- **THEN** il totale è 1400 senza guida e 2900 con la guida

#### Scenario: totale cambiato
- **WHEN** il totale inviato è diverso da quello calcolato
- **THEN** la risposta è 409 con codice `TOTAL_CHANGED` e non si salva niente

### Requirement: Endpoint pubblici della prenotazione
`GET /slots`, `GET /tariffs` e `POST /bookings` MUST rispondere senza una sessione, MUST vietare la conservazione delle risposte nella cache e MUST essere descritti nella documentazione Swagger. Dati del referente, tariffe e codice MUST NOT comparire nei log.

#### Scenario: prenotazione rifiutata o fallita
- **WHEN** una prenotazione è rifiutata, oppure il database va in errore citando i dati
- **THEN** la risposta contiene solo un codice di errore, e nel log non compaiono i dati del referente né il codice della prenotazione

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compaiono i tre endpoint, con i loro codici di risposta

### Requirement: Domanda «Chi siete?»
La pagina dei visitatori MUST cominciare con «Chi siete?», con «Visitatori» già selezionato, e MUST mostrare dopo solo ciò che serve a chi ha risposto. La risposta MUST NOT essere inviata al server.

#### Scenario: visitatori o residenti
- **WHEN** si sceglie «Visitatori» o «Residenti a Corigliano-Rossano» e si preme «Continua»
- **THEN** si apre il primo dei tre passi, con il calendario

#### Scenario: scuola o gruppo numeroso
- **WHEN** si sceglie «Scuola o gruppo numeroso» e si preme «Continua»
- **THEN** si vedono i contatti del museo, senza calendario, e si può tornare indietro

### Requirement: Passo «Data e orario»
Il primo passo MUST far scegliere un giorno con slot prenotabili, poi un orario, poi la guida. «Senza guida» MUST essere già selezionato. Le guide MUST comparire con il nome, la lingua della visita e la sua bandierina.

#### Scenario: orario scelto
- **WHEN** il visitatore sceglie un giorno e un orario
- **THEN** vede «Vuole una guida?» con il prezzo a persona, «Senza guida» selezionato e le guide libere a quell'ora

#### Scenario: nessuna guida libera
- **WHEN** nell'orario scelto non ci sono guide libere
- **THEN** la pagina lo dice, e si può continuare senza guida

#### Scenario: orario mancante
- **WHEN** il visitatore preme «Continua» senza aver scelto un orario
- **THEN** un messaggio annunciato dagli screen reader dice cosa manca

#### Scenario: nessuna visita o servizio non disponibile
- **WHEN** nella finestra non ci sono slot prenotabili, oppure l'API non risponde
- **THEN** la pagina lo dice e mostra i contatti del museo; se l'API non risponde c'è anche «Riprova»

### Requirement: Passo «Partecipanti»
Il secondo passo MUST far indicare le persone per tariffa e MUST mostrare il totale, con «IVA inclusa» e con la quota guida solo se c'è una guida. Ai visitatori MUST mostrare l'intero e tenere il ridotto sotto «Altre tariffe», ai residenti il contrario. Le tariffe per ragazzi, bambini e persone con disabilità MUST essere sempre visibili.

#### Scenario: chi ha diritto al ridotto
- **WHEN** chi ha risposto «Visitatori» apre «Altre tariffe»
- **THEN** accanto al ridotto legge a chi spetta; un residente non lo legge

#### Scenario: tariffa con persone
- **WHEN** nella tariffa sotto «Altre tariffe» c'è almeno una persona
- **THEN** quella tariffa resta visibile

#### Scenario: gruppo sopra il massimo
- **WHEN** le persone superano il massimo
- **THEN** la pagina dice subito i limiti e di contattare il museo per gruppi più grandi, e non si va avanti

#### Scenario: gruppo troppo piccolo
- **WHEN** le persone sono meno del minimo, che senza guida è 1, e si preme «Continua»
- **THEN** la pagina dice i limiti e non si va avanti

### Requirement: Passo «Referente»
Il terzo passo MUST chiedere nome, email e telefono, MUST mostrare la visita e il totale, e MUST inviare la prenotazione con «Paga e conferma», dicendo che il pagamento è simulato.

#### Scenario: dati non validi
- **WHEN** si preme «Paga e conferma» con un campo mancante o non valido
- **THEN** il messaggio è vicino al campo, il focus va al primo da correggere e non si invia niente

#### Scenario: doppia pressione
- **WHEN** si preme due volte «Paga e conferma»
- **THEN** parte una sola richiesta

### Requirement: Rifiuto senza perdere i dati
Quando il server rifiuta la prenotazione, la pagina MUST portare il visitatore dove può correggere e MUST conservare partecipanti e dati del referente.

#### Scenario: slot non più disponibile
- **WHEN** la risposta è `SLOT_NOT_AVAILABLE` o `NOT_ENOUGH_SEATS`
- **THEN** la pagina torna agli orari, letti di nuovo, dice il motivo e chiede un altro orario

#### Scenario: guida presa da un altro gruppo
- **WHEN** la risposta è `GUIDE_NOT_AVAILABLE`
- **THEN** la pagina torna alla scelta della guida, con lo stesso giorno e orario, e invita a sceglierne un'altra o a continuare senza

#### Scenario: totale cambiato
- **WHEN** la risposta è `TOTAL_CHANGED`
- **THEN** la pagina mostra il totale nuovo e chiede di confermare di nuovo

#### Scenario: limiti cambiati
- **WHEN** la risposta è `GROUP_SIZE_OUT_OF_LIMITS`
- **THEN** la pagina torna ai partecipanti, con i limiti nuovi

#### Scenario: esito sconosciuto
- **WHEN** l'API non risponde o risponde con un errore interno
- **THEN** la pagina dice che non sa se la prenotazione è riuscita e di riprovare; il nuovo invio usa lo stesso `requestId` e non ne fa due

### Requirement: Lingua dell'interfaccia
La pagina dei visitatori MUST essere in italiano, inglese, spagnolo, francese o tedesco. MUST partire dalla lingua scelta in passato, altrimenti da quella del browser se è tra le cinque, altrimenti dall'inglese. Il visitatore MUST poterla cambiare in ogni momento con IT, EN, ES, FR e DE.

#### Scenario: browser in un'altra lingua
- **WHEN** si apre la pagina per la prima volta con il browser in portoghese
- **THEN** la pagina è in inglese

#### Scenario: cambio a metà prenotazione
- **WHEN** il visitatore cambia lingua a metà di un passo
- **THEN** testi e date cambiano subito, e restano il passo, le scelte e i dati scritti

#### Scenario: ritorno sulla pagina
- **WHEN** il visitatore sceglie una lingua e ricarica la pagina
- **THEN** la pagina è nella lingua scelta

### Requirement: Schermo stretto
La pagina dei visitatori MUST potersi usare su uno schermo largo 375 px: ogni passo della prenotazione, fino alla conferma, MUST stare nella larghezza dello schermo, senza scorrimento orizzontale.

#### Scenario: prenotazione su 375 px
- **WHEN** il visitatore prenota una visita con la guida da uno schermo largo 375 px, in italiano o in tedesco
- **THEN** arriva alla conferma con il QR code e in nessun passo la pagina scorre di lato
