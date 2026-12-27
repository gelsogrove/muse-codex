# prices-and-limits Specification

## Purpose
Permettere all'amministratore di decidere i prezzi, i limiti dei partecipanti, quante visite con la guida si possono fare insieme e quante persone possono entrare nello stesso slot. I prezzi valgono per le prenotazioni nuove: una prenotazione modificata tiene i suoi. I limiti valgono anche quando si modifica una prenotazione.
## Requirements
### Requirement: Lettura e modifica di prezzi e limiti
L'amministratore MUST poter leggere con `GET /admin/prices-and-limits` i prezzi dei biglietti, la quota guida, il minimo e il massimo di partecipanti, il limite di visite contemporanee e la capienza di uno slot, e sostituirli tutti insieme con `PUT /admin/prices-and-limits`. I prezzi MUST essere in centesimi di euro. Finché nessuno li cambia MUST valere quelli iniziali.

#### Scenario: valori iniziali
- **WHEN** nessuno ha mai salvato prezzi e limiti e arriva `GET /admin/prices-and-limits`
- **THEN** la risposta è 200 con intero 700, ridotto 500, ridotto ragazzi 400, scuole 300, quota guida 500, minimo 1, massimo 16, limite di visite contemporanee `null` e capienza 50

#### Scenario: valori cambiati
- **WHEN** l'amministratore salva intero 750, massimo 20 e limite di visite contemporanee 2
- **THEN** la risposta è 204, e le letture successive restituiscono i valori nuovi, anche dopo un riavvio

#### Scenario: limite di visite contemporanee tolto
- **WHEN** c'è un limite di visite contemporanee e l'amministratore salva `null` al suo posto
- **THEN** la risposta è 204 e il limite non c'è più

### Requirement: Valori validi
Un prezzo MUST essere un numero intero di centesimi da 0 a 10000. Il minimo e il massimo di partecipanti MUST essere numeri interi da 1 a 100, e il minimo MUST NOT essere più alto del massimo. Il limite di visite contemporanee MUST essere un numero intero da 1 a 100, oppure `null`. La capienza di uno slot MUST essere un numero intero da 1 a 999, anche più basso del massimo di partecipanti. Il backend MUST rifiutare per intero una richiesta non valida.

#### Scenario: valori estremi
- **WHEN** l'amministratore salva un prezzo 0, un prezzo 10000, e minimo e massimo uguali
- **THEN** la risposta è 204

#### Scenario: prezzo non valido
- **WHEN** un prezzo è negativo, ha una frazione di centesimo, supera 10000 o non è un numero
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: limite non valido
- **WHEN** il minimo, il massimo o il limite di visite contemporanee è 0, negativo, decimale, più alto di 100 o non è un numero
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: capienza non valida
- **WHEN** la capienza è 0, negativa, decimale, più alta di 999, `null` o non è un numero
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

#### Scenario: minimo più alto del massimo
- **WHEN** l'amministratore salva minimo 10 e massimo 8
- **THEN** la risposta è 400 con codice `INVALID_GROUP_LIMITS` e non cambia niente

#### Scenario: formato non valido
- **WHEN** manca un campo, compresi il limite di visite contemporanee e la capienza, oppure il corpo non è JSON
- **THEN** la risposta è 400 con codice `INVALID_REQUEST` e non cambia niente

### Requirement: Prezzi e limiti riservati all'amministratore
I due endpoint MUST rispondere solo a un amministratore, e MUST essere descritti nella documentazione Swagger.

#### Scenario: nessuna sessione
- **WHEN** arriva una richiesta a uno dei due endpoint senza una sessione valida
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED` e non cambia niente

#### Scenario: utente che non è amministratore
- **WHEN** la richiesta arriva con la sessione di un utente con un altro ruolo
- **THEN** la risposta è 403 con codice `FORBIDDEN` e non cambia niente

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compaiono i due endpoint, con tutti i loro codici di risposta

### Requirement: Schermata «Prezzi e limiti»
Il frontend MUST mostrare all'amministratore, in italiano, prezzi e limiti, e MUST salvarli tutti insieme con «Salva». Un prezzo MUST potersi scrivere in euro, anche con i centesimi, con la virgola o con il punto. Il campo del limite di visite contemporanee, se è vuoto, MUST mostrare «nessuno» e valere come nessun limite.

#### Scenario: apertura della schermata
- **WHEN** l'amministratore apre la schermata con i valori iniziali
- **THEN** vede i prezzi 7, 5, 4, 3 e 5 euro, «Gratis» per i bambini sotto i 7 anni e per le persone con disabilità, il minimo 1, il massimo 16, «nessuno» per le visite contemporanee, 50 per la capienza, e la durata di uno slot, 60 minuti, che non si può cambiare

#### Scenario: valori salvati
- **WHEN** l'amministratore scrive «7,50» per l'intero e 2 per le visite contemporanee e preme «Salva»
- **THEN** vede la conferma, e ricaricando la pagina ritrova «7,50» e 2

#### Scenario: limite tolto
- **WHEN** l'amministratore svuota il campo delle visite contemporanee e preme «Salva»
- **THEN** vede la conferma, e ricaricando la pagina il campo mostra «nessuno»

#### Scenario: valore non valido
- **WHEN** l'amministratore scrive un prezzo o un limite non valido, o lascia vuoto un prezzo, il minimo, il massimo o la capienza, e preme «Salva»
- **THEN** un messaggio vicino al campo dice che manca un valore o quali valori sono ammessi, e non si salva niente

#### Scenario: minimo più alto del massimo
- **WHEN** l'amministratore scrive un minimo più alto del massimo e preme «Salva»
- **THEN** un messaggio annunciato dagli screen reader lo dice, non si salva niente e i valori inseriti restano nella pagina

#### Scenario: salvataggio non confermato
- **WHEN** l'API non risponde o risponde con un errore interno mentre si salva
- **THEN** la schermata dice che il salvataggio non è confermato, e i valori inseriti restano nella pagina

#### Scenario: servizio non disponibile
- **WHEN** l'API non risponde o risponde con un errore interno all'apertura della schermata
- **THEN** la schermata dice che il servizio non è disponibile, senza mostrare prezzi o limiti

#### Scenario: modifiche non salvate
- **WHEN** l'amministratore ha cambiato un prezzo o un limite senza salvare, e sceglie un'altra voce del menu
- **THEN** il browser chiede conferma, e se l'amministratore resta i valori inseriti sono ancora lì

#### Scenario: niente da salvare
- **WHEN** l'amministratore apre la schermata con valori già salvati in precedenza, non cambia niente e sceglie un'altra voce del menu
- **THEN** cambia schermata senza avvisi

