# slot-capacity Specification

## Purpose
Non far entrare in uno slot più persone della capienza. Il valore della capienza, chi lo cambia e i valori ammessi sono in `prices-and-limits`.
## Requirements
### Requirement: Posti rimasti
I posti rimasti in uno slot MUST essere la capienza meno le persone di tutte le prenotazioni confermate dello slot, con e senza guida e di ogni tariffa, comprese quelle gratuite. MUST NOT essere meno di 0.

#### Scenario: prenotazioni con e senza guida
- **WHEN** la capienza è 50 e nello slot ci sono un gruppo di 16 persone con la guida e uno di 14 senza
- **THEN** restano 20 posti

#### Scenario: capienza abbassata
- **WHEN** nello slot ci sono 30 persone e l'amministratore porta la capienza a 20
- **THEN** le prenotazioni già fatte restano, lo slot ha 0 posti e non accetta altre persone

#### Scenario: prenotazione cancellata
- **WHEN** l'amministratore cancella una prenotazione di 6 persone
- **THEN** quei 6 posti tornano liberi nello slot

#### Scenario: prenotazione modificata
- **WHEN** l'amministratore modifica una prenotazione di 40 persone, l'unica di uno slot con capienza 50
- **THEN** le sue 40 persone non si contano due volte: il gruppo può arrivare a 50

### Requirement: Nessuno supera la capienza
Il backend MUST NOT accettare una prenotazione con più persone dei posti rimasti, del visitatore o dell'amministratore, nemmeno con la conferma del gruppo. Se nessun controllo precedente la rifiuta (l'ordine è in `visitor-booking` e, per l'amministratore, in `admin-bookings`), MUST rispondere 409 con codice `NOT_ENOUGH_SEATS`. MUST valere anche per prenotazioni che arrivano insieme.

#### Scenario: ultimi posti
- **WHEN** restano 4 posti e arriva un gruppo di 4 persone
- **THEN** la prenotazione è accettata

#### Scenario: posti insufficienti
- **WHEN** restano 3 posti e arriva un gruppo di 4 persone
- **THEN** la risposta è 409 con codice `NOT_ENOUGH_SEATS` e non si salva niente

#### Scenario: prenotazioni insieme
- **WHEN** la capienza è 50 e dieci gruppi di 16 persone prenotano insieme lo stesso slot vuoto
- **THEN** tre sono accettati e sette ricevono 409 con codice `NOT_ENOUGH_SEATS`

#### Scenario: amministratore con la conferma
- **WHEN** l'amministratore prenota con `confirmed: true` per più persone dei posti rimasti
- **THEN** la risposta è 409 con codice `NOT_ENOUGH_SEATS`

### Requirement: Posti mostrati al visitatore
`GET /slots` MUST NOT contenere gli slot pieni, e MUST dire i posti rimasti, in `seatsLeft`, solo quando sono meno del massimo di partecipanti per gruppo. La pagina MUST mostrarli accanto all'orario e MUST fermare un gruppo che non ci sta mentre si indicano le persone.

#### Scenario: slot pieno
- **WHEN** uno slot ha 0 posti
- **THEN** non compare in `GET /slots` né nella pagina

#### Scenario: molti posti
- **WHEN** il massimo per gruppo è 16 e restano almeno 16 posti
- **THEN** `seatsLeft` manca e la pagina non dice quanti posti restano

#### Scenario: pochi posti
- **WHEN** il massimo per gruppo è 16 e restano 3 posti
- **THEN** `seatsLeft` è 3 e accanto all'orario si legge «Restano 3 posti»

#### Scenario: gruppo che non ci sta
- **WHEN** restano 3 posti e il visitatore indica 4 persone
- **THEN** la pagina lo dice subito e non va avanti; tornando indietro può scegliere un altro orario senza perdere le persone indicate

### Requirement: Posti mostrati all'amministratore
`GET /admin/booking-options` MUST dire i posti rimasti di ogni slot, anche di quelli pieni. La schermata della nuova prenotazione MUST mostrarli accanto a ogni orario.

#### Scenario: slot pieno
- **WHEN** l'amministratore apre gli orari di un giorno con uno slot pieno
- **THEN** quell'orario è segnato «completo» e non si può scegliere, gli altri mostrano quanti posti hanno

#### Scenario: posti insufficienti al salvataggio
- **WHEN** l'amministratore salva un gruppo più grande dei posti rimasti
- **THEN** la schermata dice di scegliere un altro orario o di alzare prima la capienza in «Prezzi e limiti», e i dati inseriti restano
