# personal-data-retention Specification

## Purpose
Togliere da soli, 12 mesi dopo la visita, nome, email e telefono di chi ha prenotato, lasciando il resto della prenotazione, che serve alle statistiche. Come l'amministratore vede una prenotazione ripulita è descritto in `admin-bookings`.
## Requirements
### Requirement: Dati del referente eliminati dopo 12 mesi
Il backend MUST svuotare nome, email e telefono del referente di ogni prenotazione la cui visita è passata da più di 12 mesi, contando i giorni all'ora del museo: i dati MUST restare fino all'anniversario della visita compreso, e MUST essere eliminati dal giorno dopo. MUST valere anche per le prenotazioni cancellate, contando dal giorno salvato nella prenotazione.

#### Scenario: visita di più di 12 mesi fa
- **WHEN** la visita era il 10 marzo 2027 ed è l'11 marzo 2028
- **THEN** nome, email e telefono del referente di quella prenotazione sono vuoti

#### Scenario: giorno dell'anniversario
- **WHEN** la visita era il 10 marzo 2027 ed è il 10 marzo 2028
- **THEN** la prenotazione non cambia

#### Scenario: visita di meno di 12 mesi fa
- **WHEN** la visita è passata da 11 mesi
- **THEN** la prenotazione non cambia

#### Scenario: anno bisestile
- **WHEN** la visita era il 29 febbraio 2028
- **THEN** i dati restano fino al 28 febbraio 2029 e sono eliminati dal 1° marzo 2029

#### Scenario: prenotazione cancellata
- **WHEN** una prenotazione cancellata aveva la visita prevista più di 12 mesi fa
- **THEN** i suoi dati del referente sono eliminati come quelli delle altre

#### Scenario: dati riscritti
- **WHEN** l'amministratore riscrive nome e telefono in una prenotazione con la visita passata da più di 12 mesi, senza spostarla
- **THEN** quei dati sono eliminati di nuovo al giro successivo

### Requirement: Eliminazione senza intervento
L'eliminazione MUST avvenire senza che nessuno la avvii: quando l'API parte, e poi ogni ora. Ogni giro MUST ripulire tutte le prenotazioni oltre i 12 mesi, comprese quelle rimaste indietro. Un giro fallito MUST NOT fermare l'API, e il giro successivo MUST riprovare.

#### Scenario: avvio dell'API
- **WHEN** l'API parte e ci sono prenotazioni con la visita passata da più di 12 mesi
- **THEN** i loro dati del referente sono eliminati, senza nessun comando

#### Scenario: API rimasta spenta
- **WHEN** l'API è rimasta spenta per un mese e riparte
- **THEN** elimina anche i dati delle prenotazioni che nel frattempo hanno superato i 12 mesi

#### Scenario: giro fallito
- **WHEN** il database non risponde durante un giro
- **THEN** l'API continua a funzionare, e il giro dell'ora dopo riprova

#### Scenario: due copie dell'API
- **WHEN** due copie dell'API eliminano nello stesso momento
- **THEN** il risultato è lo stesso di una sola: rifare l'eliminazione non cambia niente

### Requirement: Il resto della prenotazione resta
L'eliminazione MUST toccare solo nome, email e telefono del referente. Giorno, ora, lingua, guida, persone per tariffa, totale, pagamento, stato, ora dell'ingresso, codice e identificativo della richiesta MUST restare come sono. Limite noto: ciò che resta non è anonimo, perché il codice, confrontato con le copie delle email o con un backup, riporta a chi ha prenotato.

#### Scenario: statistiche di un periodo passato
- **WHEN** si leggono le statistiche di un periodo le cui prenotazioni sono state ripulite
- **THEN** i numeri sono gli stessi di prima dell'eliminazione

#### Scenario: codice dopo 12 mesi
- **WHEN** all'ingresso arriva il codice di una prenotazione ripulita
- **THEN** il codice è ancora riconosciuto, e la risposta è un rifiuto senza dati del visitatore: prenotazione cancellata, codice già usato se il gruppo era entrato, altrimenti prenotazione di un altro giorno

### Requirement: Niente dati personali nei log
Il backend MUST scrivere nel log, dopo un giro che ha eliminato qualcosa, solo quante prenotazioni ha ripulito, e dopo un giro fallito solo il codice dell'errore. Nome, email e telefono del referente MUST NOT comparire nei log.

#### Scenario: eliminazione riuscita
- **WHEN** un giro elimina i dati di tre prenotazioni
- **THEN** il log riporta il numero tre, senza nomi né contatti

#### Scenario: niente da eliminare
- **WHEN** un giro non trova niente da eliminare
- **THEN** non scrive niente nel log

#### Scenario: errore del database
- **WHEN** il database risponde con un errore il cui testo cita i dati di una riga
- **THEN** nel log compare solo il codice dell'errore
