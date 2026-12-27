# booking-confirmation Specification

## Purpose
Dare a chi prenota un codice da mostrare all'ingresso: a video, come QR code, e in un PDF.
## Requirements
### Requirement: Codice della prenotazione
Il backend MUST dare a ogni prenotazione un codice casuale e diverso da tutti gli altri, di 12 simboli in tre gruppi di quattro, per esempio `7K3M-9QXT-2BFW`. I simboli MUST essere cifre e lettere maiuscole, senza I, L, O e U. Il codice MUST restare lo stesso quando l'amministratore modifica la prenotazione.

#### Scenario: due prenotazioni
- **WHEN** si fanno due prenotazioni
- **THEN** hanno due codici diversi, e da uno non si ricava l'altro

### Requirement: Riepilogo a video
Dopo la prenotazione la pagina dei visitatori MUST mostrare il QR code con il codice scritto sotto, il giorno, l'ora, la guida, le persone e il totale pagato con «IVA inclusa». MUST mostrare quello che ha salvato il server. Il QR code MUST contenere solo il codice.

#### Scenario: con la guida
- **WHEN** la prenotazione ha la guida Maria e la visita in italiano
- **THEN** il riepilogo mostra «Maria (Italiano)», senza il cognome

#### Scenario: senza guida
- **WHEN** la prenotazione non ha una guida
- **THEN** il riepilogo mostra «Senza guida»

#### Scenario: lettura del QR code
- **WHEN** un lettore legge il QR code a video
- **THEN** ottiene lo stesso codice scritto sotto

#### Scenario: promemoria
- **WHEN** compare il riepilogo
- **THEN** la pagina invita a scaricare il QR code e a mostrarlo all'ingresso, e avverte che l'email può non arrivare

#### Scenario: modifiche non comprese
- **WHEN** un invio dall'esito sconosciuto aveva già fatto la prenotazione, e il visitatore ha cambiato qualcosa prima di riprovare
- **THEN** il riepilogo mostra la prenotazione già fatta, dice che le modifiche non sono comprese e mostra i contatti del museo

### Requirement: PDF con il QR code
Il visitatore MUST poter scaricare il QR code in PDF dal riepilogo, nella lingua della pagina. Il PDF MUST contenere il museo, il QR code, il codice, il giorno con l'anno, l'ora, la guida con la lingua della visita o «Senza guida», il numero di persone e «Per modificare o annullare contatti il museo» con telefoni ed email. MUST NOT contenere nome, email o telefono del referente, le tariffe né il totale, che possono rivelare una disabilità.

#### Scenario: PDF scaricato
- **WHEN** il visitatore preme «Scarica il QR code in PDF»
- **THEN** scarica `museo-codex-<giorno>.pdf`, e il QR code del file contiene lo stesso codice di quello a video

#### Scenario: PDF non creato
- **WHEN** il PDF non si può creare
- **THEN** la pagina lo dice e invita a fotografare il QR code
