# statistics Specification

## Purpose
Dire all'amministratore come vanno le visite in un periodo, con soli totali: visitatori, prenotazioni, incasso simulato, e quattro ripartizioni. Nessun dato di chi ha prenotato.
## Requirements
### Requirement: Totali di un periodo
Il backend MUST restituire con `GET /admin/statistics?from=&to=` i totali delle prenotazioni non cancellate la cui visita è tra i due giorni, estremi compresi, anche se la visita deve ancora avvenire. MUST contare la data della visita, non quella in cui si è prenotato. La risposta MUST avere il numero di visitatori, il numero di prenotazioni e l'incasso in centesimi.

#### Scenario: esempio del museo
- **WHEN** nel mese ci sono due prenotazioni, una in italiano con Maria (3 interi e 1 ridotto, 46 euro) e una in inglese con Luca (12 scuole, 96 euro)
- **THEN** la risposta ha 16 visitatori, 2 prenotazioni e 14200 centesimi, una visita in italiano e una in inglese, una visita per ognuna delle due guide, e 3 interi, 1 ridotto e 12 scuole

#### Scenario: periodo diverso
- **WHEN** il periodo non comprende il giorno di una visita
- **THEN** quella prenotazione non conta in nessun numero

#### Scenario: prenotazione cancellata
- **WHEN** una prenotazione del periodo è cancellata
- **THEN** non conta in nessun numero

#### Scenario: gruppo mai arrivato
- **WHEN** l'ingresso di una prenotazione confermata non è stato registrato
- **THEN** la prenotazione conta lo stesso

#### Scenario: periodo senza prenotazioni
- **WHEN** nel periodo non c'è nessuna prenotazione confermata
- **THEN** la risposta è 200 con tutti i numeri a zero e nessuna guida

### Requirement: Incasso simulato
L'incasso MUST essere la somma dei totali salvati nelle prenotazioni, e MUST NOT essere ricalcolato con i prezzi di adesso.

#### Scenario: prezzi cambiati dopo
- **WHEN** l'amministratore cambia i prezzi dopo una prenotazione
- **THEN** l'incasso conta il totale salvato in quella prenotazione

#### Scenario: prenotazione modificata
- **WHEN** l'amministratore ha modificato una prenotazione
- **THEN** l'incasso conta il suo totale aggiornato

### Requirement: Ripartizioni
La risposta MUST avere i visitatori di ogni mese toccato dal periodo, le visite per ognuna delle cinque lingue, le persone per tariffa e le visite per guida. Mesi, lingue e tariffe MUST esserci sempre tutti, anche a zero. Le guide MUST esserci solo se hanno almeno una visita, da chi ne ha di più, con numero, nome e cognome, e MUST essere raggruppate per numero. Le tariffe MUST essere intero, ridotto, ragazzi, scuole e gratis: i bambini sotto i 7 anni e le persone con disabilità MUST uscire insieme in «gratis», e MUST NOT uscire separati. Limite noto: il dato non è mostrato, ma chi conosce i prezzi può a volte ricavarlo dall'incasso di un periodo con sole visite guidate, perché con la guida le persone con disabilità pagano la quota guida e i bambini no.

#### Scenario: prenotazione senza guida
- **WHEN** una prenotazione non ha la guida
- **THEN** conta tra i visitatori, le persone per tariffa e l'incasso, ma non tra le visite per lingua né tra quelle per guida

#### Scenario: mesi del periodo
- **WHEN** il periodo va da dicembre a febbraio, e in gennaio non c'è nessuna prenotazione
- **THEN** la risposta ha i tre mesi in ordine, con gennaio a zero

#### Scenario: due guide con lo stesso nome
- **WHEN** due guide con lo stesso nome e cognome hanno visite nel periodo
- **THEN** la risposta ha due righe distinte

#### Scenario: guida disattivata
- **WHEN** una guida disattivata ha visite nel periodo
- **THEN** quelle visite contano, con il suo nome

#### Scenario: tariffe gratuite
- **WHEN** nel periodo ci sono 2 bambini sotto i 7 anni e 1 persona con disabilità
- **THEN** la risposta ha 3 persone in «gratis», senza dire quante sono le une e gli altri

### Requirement: Periodo valido
Il backend MUST rifiutare con 400 e codice `INVALID_REQUEST`, senza leggere le prenotazioni, un periodo con una data mancante o che non esiste, con la fine prima dell'inizio, o più lungo di 5 anni.

#### Scenario: date non valide
- **WHEN** manca una data, oppure una data non esiste, come `2027-02-30`
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

#### Scenario: date invertite
- **WHEN** la fine viene prima dell'inizio
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

#### Scenario: periodo troppo lungo
- **WHEN** il periodo comincia il 1° gennaio 2027
- **THEN** il 31 dicembre 2031 è accettato come fine, e il 1° gennaio 2032 è rifiutato con 400

### Requirement: Statistiche riservate e senza dati personali
L'endpoint MUST rispondere solo a un amministratore e MUST essere descritto nella documentazione Swagger. La risposta MUST contenere solo totali e, delle guide, numero, nome e cognome. Il backend MUST NOT leggere dal database nome, email, telefono o codice delle prenotazioni per calcolarli.

#### Scenario: nessuna sessione
- **WHEN** arriva la richiesta senza una sessione valida
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED`

#### Scenario: operatore
- **WHEN** arriva la richiesta con la sessione di un operatore
- **THEN** la risposta è 403 con codice `FORBIDDEN`

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compare l'endpoint, con tutti i suoi codici di risposta

### Requirement: Schermata «Statistiche»
Il frontend MUST mostrare all'amministratore, in italiano, in `/admin/statistiche`, la scelta del periodo, i tre totali e le quattro ripartizioni, aprendosi sugli ultimi 30 giorni. Ogni ripartizione MUST essere una tabella con il numero scritto accanto alla barra. I numeri MUST riferirsi sempre al periodo scritto sopra di loro.

#### Scenario: apertura
- **WHEN** l'amministratore apre «Statistiche» dal menu
- **THEN** vede il periodo degli ultimi 30 giorni, con «Dal», «Al», «Mostra» e «Ultimi 30 giorni», i riquadri «Visitatori», «Prenotazioni» e «Incasso simulato», e le tabelle «Visitatori per mese», «Lingua della visita», «Persone per tariffa» e «Visite per guida»

#### Scenario: periodo cambiato
- **WHEN** l'amministratore sceglie due date e preme «Mostra»
- **THEN** i numeri sono quelli del periodo nuovo, e sopra di loro è scritto il periodo

#### Scenario: periodo senza prenotazioni
- **WHEN** nel periodo non c'è nessuna prenotazione
- **THEN** i numeri sono a zero e la schermata dice «Nessuna prenotazione in questo periodo.»

#### Scenario: nessuna visita con la guida
- **WHEN** nel periodo ci sono solo prenotazioni senza guida
- **THEN** la tabella delle guide è sostituita da «Nessuna visita con la guida in questo periodo.»

#### Scenario: date non valide
- **WHEN** manca una data, «Al» viene prima di «Dal», oppure il periodo è più lungo di 5 anni
- **THEN** un messaggio dice cosa correggere, e i numeri restano quelli del periodo scritto sopra

#### Scenario: servizio non disponibile
- **WHEN** l'API non risponde o risponde con un errore interno
- **THEN** la schermata dice che il servizio non è disponibile

#### Scenario: lettore di schermo
- **WHEN** si legge una tabella con uno screen reader
- **THEN** ogni riga dice la voce e il suo numero; la barra non viene letta

