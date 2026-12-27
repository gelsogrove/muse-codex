# visit-calendar Specification

## Purpose
Dire quali visite si possono fare in un giorno, e permettere all'amministratore di cambiare periodi, orari, chiusure e singoli giorni. Le prenotazioni si fanno solo in questi orari, e una modifica al calendario che ne lascerebbe fuori una già fatta è rifiutata.
## Requirements
### Requirement: Slot di un giorno di apertura
Il dominio MUST restituire, per un giorno di apertura, gli inizi degli slot di 60 minuti del periodo che contiene quel giorno. In un giorno festivo MUST usare il periodo riservato ai festivi che lo contiene, se c'è, altrimenti quello normale.

#### Scenario: inverno
- **WHEN** si chiedono con i valori iniziali gli slot di martedì 12 gennaio 2027
- **THEN** iniziano alle 10:00, 11:30 e 15:00

#### Scenario: festivo d'inverno
- **WHEN** si chiedono con i valori iniziali gli slot del 6 gennaio 2027
- **THEN** iniziano alle 10:00 e 16:00

#### Scenario: estate
- **WHEN** si chiedono con i valori iniziali gli slot di martedì 6 luglio 2027
- **THEN** iniziano alle 10:00, 11:30, 16:00 e 17:30

#### Scenario: festivo d'estate
- **WHEN** si chiedono con i valori iniziali gli slot del 15 agosto 2027
- **THEN** iniziano alle 10:00, 11:30, 16:00 e 17:30

#### Scenario: confini dei periodi
- **WHEN** si chiedono con i valori iniziali gli slot del 30 giugno, 1° luglio, 7 settembre e 8 settembre 2027
- **THEN** il 30 giugno e l'8 settembre hanno gli slot d'inverno, il 1° luglio e il 7 settembre quelli d'estate

### Requirement: Giorni di chiusura
Il dominio MUST NOT restituire slot in un giorno di chiusura settimanale del suo periodo o in un giorno di chiusura speciale, salvo che sia stato aperto a mano. Una chiusura speciale MUST ripetersi ogni anno, e MUST poter essere una data fissa o la Pasqua.

#### Scenario: chiusura settimanale
- **WHEN** si chiedono con i valori iniziali gli slot di lunedì 11 gennaio o di lunedì 5 luglio 2027
- **THEN** l'elenco è vuoto

#### Scenario: lunedì di agosto
- **WHEN** si chiedono con i valori iniziali gli slot di lunedì 2 agosto 2027
- **THEN** iniziano alle 10:00, 11:30, 16:00 e 17:30

#### Scenario: chiusure speciali
- **WHEN** si chiedono con i valori iniziali gli slot del 1° gennaio e del 25 dicembre 2027, e di Pasqua, che è il 28 marzo 2027 e il 16 aprile 2028
- **THEN** l'elenco è sempre vuoto

### Requirement: Giorni festivi
Il dominio MUST considerare festivi il 1° e il 6 gennaio, Pasqua, il Lunedì dell'Angelo, il 25 aprile, il 1° maggio, il 2 giugno, il 15 agosto, il 4 ottobre dal 2026, il 1° novembre, l'8, il 25 e il 26 dicembre. Se un festivo cade di lunedì, MUST valere il giorno di chiusura del periodo riservato ai festivi.

#### Scenario: domenica
- **WHEN** si chiedono con i valori iniziali gli slot di domenica 10 gennaio 2027
- **THEN** iniziano alle 10:00, 11:30 e 15:00, come in un giorno feriale

#### Scenario: festivo di lunedì
- **WHEN** si chiedono con i valori iniziali gli slot del Lunedì dell'Angelo, 29 marzo 2027
- **THEN** l'elenco è vuoto

#### Scenario: festivi aperti di lunedì
- **WHEN** il periodo dei festivi d'inverno non ha un giorno di chiusura e si chiedono gli slot del 29 marzo 2027
- **THEN** iniziano alle 10:00 e 16:00

### Requirement: Apertura e chiusura di un singolo giorno
L'amministratore MUST poter aprire o chiudere un giorno con `PUT /admin/calendar/days/{day}`, e la sua scelta MUST prevalere sulle altre regole. Una scelta uguale a ciò che le regole dicono già MUST NOT essere ricordata: quel giorno continua a seguire le regole, anche se cambiano dopo.

#### Scenario: giorno chiuso a mano
- **WHEN** l'amministratore chiude martedì 6 luglio 2027
- **THEN** la risposta è 204 e quel giorno non ha più slot

#### Scenario: giorno aperto a mano
- **WHEN** l'amministratore apre lunedì 5 luglio 2027, che sarebbe chiuso
- **THEN** la risposta è 204 e quel giorno ha gli slot d'estate

#### Scenario: chiusura speciale aperta a mano
- **WHEN** l'amministratore apre il 25 dicembre 2027
- **THEN** quel giorno ha gli slot dei festivi d'inverno

#### Scenario: ritorno alle regole
- **WHEN** l'amministratore chiude martedì 6 luglio 2027, poi lo riapre, e dopo imposta il martedì come giorno di chiusura dell'estate
- **THEN** il 6 luglio 2027 è chiuso, come gli altri martedì d'estate

#### Scenario: richiesta non valida
- **WHEN** il giorno non esiste, come `2027-02-30`, oppure `open` manca o non è un booleano
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

### Requirement: Configurazione del calendario
L'amministratore MUST poter leggere con `GET /admin/calendar` i periodi e le chiusure speciali, e sostituirli tutti insieme con `PUT /admin/calendar`. Finché nessuno li cambia MUST valere quelli iniziali del museo.

#### Scenario: valori iniziali
- **WHEN** nessuno ha mai salvato la configurazione e arriva `GET /admin/calendar`
- **THEN** la risposta è 200 con inverno, festivi d'inverno ed estate, e con le chiusure del 1° gennaio, di Pasqua e del 25 dicembre

#### Scenario: configurazione cambiata
- **WHEN** l'amministratore salva una configurazione valida con un orario e una chiusura speciale diversi
- **THEN** la risposta è 204, e le letture successive e gli slot dei giorni seguono i valori nuovi, anche dopo un riavvio

#### Scenario: singoli giorni conservati
- **WHEN** l'amministratore salva la configurazione dopo aver chiuso un giorno a mano
- **THEN** quel giorno resta chiuso

### Requirement: Configurazione coerente
Il backend MUST rifiutare per intero una configurazione in cui un giorno dell'anno non ha esattamente un periodo normale, in cui due periodi riservati ai festivi si sovrappongono, oppure in cui gli orari o gli inizi degli slot non sono coerenti.

#### Scenario: giorni scoperti o doppi
- **WHEN** arriva una configurazione in cui un giorno, 29 febbraio compreso, non ha nessun periodo normale o ne ha due
- **THEN** la risposta è 400 con codice `INVALID_PERIODS` e la configurazione resta quella di prima

#### Scenario: visita fuori orario
- **WHEN** un inizio porta la visita di 60 minuti fuori dalla mattina e dal pomeriggio del suo periodo, per esempio le 11:30 con la mattina che finisce alle 12:00
- **THEN** la risposta è 400 con codice `INVALID_OPENING_HOURS` e la configurazione resta quella di prima

#### Scenario: visite troppo vicine
- **WHEN** due inizi dello stesso periodo distano meno di 60 minuti
- **THEN** la risposta è 400 con codice `INVALID_OPENING_HOURS`

#### Scenario: orari in disordine
- **WHEN** in un periodo la mattina o il pomeriggio finisce prima di iniziare, oppure il pomeriggio inizia prima della fine della mattina
- **THEN** la risposta è 400 con codice `INVALID_OPENING_HOURS`

#### Scenario: formato non valido
- **WHEN** manca un campo, una data o un orario non esiste, un periodo non ha inizi, una chiusura è ripetuta, oppure il corpo non è JSON
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Giorni di un mese
Il backend MUST restituire con `GET /admin/calendar/days` tutti i giorni del mese chiesto, ognuno con gli inizi dei suoi slot.

#### Scenario: mese con giorni chiusi
- **WHEN** arriva `GET /admin/calendar/days?month=2027-07`
- **THEN** la risposta è 200 con 31 giorni, e i lunedì hanno l'elenco degli slot vuoto

#### Scenario: mese non valido
- **WHEN** il mese manca o non esiste, come `2027-13`
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

### Requirement: Prenotazioni protette dalle modifiche
`PUT /admin/calendar/days/{day}` e `PUT /admin/calendar` MUST rifiutare con 409 e codice `DAYS_WITH_BOOKINGS` una modifica dopo la quale una visita prenotata, non cancellata e non ancora cominciata non è più tra gli slot del suo giorno. MUST valere con e senza guida, e senza limite di mesi. La risposta MUST elencare in `days` i giorni interessati, in ordine e senza doppioni, e niente della modifica MUST restare salvato. Una prenotazione che era già fuori dagli slot prima della modifica MUST NOT bloccarla. Le modifiche al calendario e le prenotazioni MUST aspettarsi a vicenda.

#### Scenario: giorno con una prenotazione
- **WHEN** l'amministratore chiude un giorno futuro che ha una prenotazione confermata, anche senza guida
- **THEN** la risposta è 409 con codice `DAYS_WITH_BOOKINGS` e quel giorno in `days`, e il giorno resta aperto

#### Scenario: ora di inizio tolta
- **WHEN** l'amministratore salva un periodo senza le 11:30, e due giorni di quel periodo hanno prenotazioni alle 11:30
- **THEN** la risposta è 409 con i due giorni in `days`, e periodi e orari restano quelli di prima

#### Scenario: chiusura speciale
- **WHEN** l'amministratore aggiunge una chiusura speciale in un giorno che ha prenotazioni
- **THEN** la risposta è 409 e la chiusura non è salvata

#### Scenario: prenotazione cancellata o passata
- **WHEN** nel giorno ci sono solo prenotazioni cancellate, oppure visite già cominciate
- **THEN** il giorno si chiude

#### Scenario: prenotazione e chiusura insieme
- **WHEN** una prenotazione e la chiusura dello stesso giorno arrivano insieme
- **THEN** ne passa una sola: o la prenotazione è rifiutata perché il giorno è chiuso, o la chiusura è rifiutata perché il giorno ha una prenotazione

### Requirement: Calendario riservato all'amministratore
Ogni endpoint del calendario MUST rispondere solo a un amministratore, e MUST essere descritto nella documentazione Swagger.

#### Scenario: nessuna sessione
- **WHEN** arriva una richiesta a uno dei quattro endpoint senza una sessione valida
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED` e non cambia niente

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compaiono i quattro endpoint, con tutti i loro codici di risposta

### Requirement: Schermata «Aperture e orari»
Il frontend MUST mostrare all'amministratore, in italiano, periodi, calendario del mese e chiusure speciali, e MUST permettergli di cambiarli.

#### Scenario: apertura della schermata
- **WHEN** l'amministratore apre la schermata
- **THEN** vede per ogni periodo date, mattina, pomeriggio, inizi degli slot e giorno di chiusura, il calendario del mese con i giorni chiusi sbarrati, e le chiusure speciali

#### Scenario: giorno toccato
- **WHEN** l'amministratore tocca un giorno aperto del calendario, senza prenotazioni
- **THEN** il giorno diventa chiuso, e lo è ancora dopo aver ricaricato la pagina

#### Scenario: configurazione salvata
- **WHEN** l'amministratore cambia un orario e preme «Salva»
- **THEN** vede la conferma, e il calendario del mese segue i valori nuovi

#### Scenario: chiusura speciale aggiunta o tolta
- **WHEN** l'amministratore aggiunge o toglie una chiusura speciale
- **THEN** la modifica si salva subito, senza «Salva», e il calendario del mese la mostra; le modifiche ai periodi non ancora salvate restano nella pagina

#### Scenario: calendario cambiato nel frattempo da un altro
- **WHEN** l'amministratore aggiunge o toglie una chiusura speciale da una pagina aperta prima che un altro salvasse periodi o chiusure
- **THEN** cambia solo quella chiusura, e ciò che ha salvato l'altro resta

#### Scenario: chiusura speciale non confermata
- **WHEN** l'API non risponde, o risponde con un errore diverso dal rifiuto per prenotazioni, mentre si salva una chiusura speciale
- **THEN** la pagina rilegge le chiusure dal server, mostra quelle, e dice che la modifica non è confermata

#### Scenario: configurazione rifiutata
- **WHEN** il server rifiuta la configurazione perché non è valida
- **THEN** un messaggio annunciato dagli screen reader dice se il problema è nei periodi o negli orari, e i valori inseriti restano nella pagina

#### Scenario: servizio non disponibile
- **WHEN** l'API non risponde o risponde con un errore interno
- **THEN** la pagina dice che il servizio non è disponibile, e non mostra come salvata una modifica che non lo è

#### Scenario: uso da tastiera e screen reader
- **WHEN** si arriva a un giorno del calendario con la tastiera
- **THEN** il pulsante dice la data per esteso e se il giorno è aperto o chiuso

#### Scenario: giorno con prenotazioni
- **WHEN** l'amministratore tocca un giorno aperto che ha prenotazioni
- **THEN** il giorno resta aperto, e la schermata dice che non è stato chiuso perché ha prenotazioni, da spostare o cancellare prima in «Prenotazioni»

#### Scenario: salvataggio che lascia fuori prenotazioni
- **WHEN** l'amministratore salva periodi, orari o chiusure speciali che lascerebbero fuori delle prenotazioni
- **THEN** la schermata dice che non è stato salvato niente ed elenca tutti i giorni interessati. I periodi e gli orari scritti restano nella pagina; una chiusura speciale rifiutata va scelta di nuovo
