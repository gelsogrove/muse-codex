# admin-access Specification

## Purpose
Far entrare nell'area amministrativa solo un amministratore, e rifiutare chiunque altro.
## Requirements
### Requirement: Area amministrativa protetta
Il backend MUST rifiutare ogni richiesta sotto `/admin` che non porta una sessione valida di un amministratore, prima di eseguire qualunque altra cosa. Ogni risposta sotto `/admin`, anche un rifiuto, MUST avere `Cache-Control: no-store`.

#### Scenario: nessuna sessione
- **WHEN** arriva `GET /admin/me` senza cookie di sessione
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED`

#### Scenario: percorso amministrativo che non esiste
- **WHEN** arriva una richiesta senza sessione a un percorso qualunque sotto `/admin`
- **THEN** la risposta è 401, come per un percorso esistente

#### Scenario: sessione inventata o scaduta
- **WHEN** il cookie contiene un valore sconosciuto o una sessione scaduta
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED`

#### Scenario: utente che non è amministratore
- **WHEN** la sessione è valida ma l'utente ha un altro ruolo
- **THEN** la risposta è 403 con codice `FORBIDDEN`

#### Scenario: amministratore
- **WHEN** arriva `GET /admin/me` con la sessione di un amministratore
- **THEN** la risposta è 200 con il suo nome utente

### Requirement: Endpoint nuovi protetti per impostazione
Ogni endpoint documentato MUST rifiutare le richieste senza sessione, a meno che sia in un elenco esplicito di endpoint pubblici.

#### Scenario: endpoint nuovo senza controllo
- **WHEN** si aggiunge alla documentazione Swagger un endpoint che risponde senza sessione e non è nell'elenco dei pubblici
- **THEN** un test unitario fallisce e indica quell'endpoint

### Requirement: Accesso con credenziali
Il backend MUST aprire una sessione con `POST /session` solo se nome utente e password sono corretti, e MUST NOT dire quale dei due è sbagliato.

#### Scenario: credenziali corrette
- **WHEN** arrivano nome utente e password corretti
- **THEN** la risposta è 204 e imposta il cookie di sessione

#### Scenario: credenziali sbagliate
- **WHEN** la password è sbagliata, oppure il nome utente non esiste
- **THEN** la risposta è 401 con codice `INVALID_CREDENTIALS`, identica nei due casi, e nessun cookie viene impostato

#### Scenario: richiesta non valida
- **WHEN** manca un campo, un campo non è un testo, è vuoto o troppo lungo, oppure il corpo non è JSON
- **THEN** la risposta è 400 con codice `INVALID_REQUEST`

#### Scenario: corpo troppo grande
- **WHEN** il corpo supera 4 kB
- **THEN** la risposta è 413 con codice `INVALID_REQUEST`

### Requirement: Limite ai tentativi falliti
Dopo 5 tentativi falliti con lo stesso nome utente entro 15 minuti dal primo, il backend MUST rifiutare gli altri fino alla fine dei 15 minuti, senza controllare la password.

#### Scenario: nome utente bloccato
- **WHEN** arriva un sesto tentativo entro 15 minuti dal primo, anche con la password corretta
- **THEN** la risposta è 429 con codice `TOO_MANY_ATTEMPTS` e nessuna sessione viene aperta

#### Scenario: nome utente inesistente
- **WHEN** i tentativi usano un nome utente che non esiste
- **THEN** il blocco funziona allo stesso modo, così non rivela quali nomi esistono

#### Scenario: fine del blocco
- **WHEN** sono passati 15 minuti dal primo tentativo fallito
- **THEN** il conteggio riparte e le credenziali corrette aprono una sessione

#### Scenario: accesso riuscito
- **WHEN** l'accesso riesce prima del blocco
- **THEN** il conteggio per quel nome utente si azzera

### Requirement: Sessione
La sessione MUST avere un codice casuale, durare 8 ore dall'accesso e viaggiare in un cookie che JavaScript non può leggere e che il browser non invia dagli altri siti.

#### Scenario: attributi del cookie
- **WHEN** l'accesso riesce
- **THEN** il cookie è `HttpOnly`, `Secure` e `SameSite=Strict`

#### Scenario: contenuto del database
- **WHEN** si leggono le sessioni salvate nel database
- **THEN** si trova solo l'hash del codice, che non basta per entrare

#### Scenario: scadenza
- **WHEN** sono passate 8 ore dall'accesso
- **THEN** la sessione non è più accettata, anche se è stata usata nel frattempo

### Requirement: Uscita
Il backend MUST eliminare la sessione dal server con `DELETE /session`.

#### Scenario: uscita
- **WHEN** arriva `DELETE /session` con una sessione valida
- **THEN** la risposta è 204 e lo stesso cookie, usato di nuovo, viene rifiutato con 401

#### Scenario: uscita senza sessione
- **WHEN** arriva `DELETE /session` senza una sessione valida
- **THEN** la risposta è 204

### Requirement: Creazione dell'amministratore
Un comando sul server MUST creare l'amministratore con una password casuale. Il repository MUST NOT contenere credenziali predefinite, e il database MUST NOT contenere password in chiaro.

#### Scenario: database appena creato
- **WHEN** nessun amministratore è stato creato
- **THEN** nessuna credenziale permette di entrare

#### Scenario: primo amministratore
- **WHEN** si lancia il comando con un nome utente nuovo
- **THEN** il comando mostra una sola volta la password generata, che permette di entrare, e nel database ne resta solo l'hash scrypt

#### Scenario: password persa
- **WHEN** si lancia il comando con un nome utente che esiste
- **THEN** la nuova password sostituisce la precedente, e le sessioni aperte e l'eventuale blocco di quell'utente si eliminano

#### Scenario: cambio della password durante un accesso
- **WHEN** la password cambia mentre un accesso con quella vecchia è in corso
- **THEN** quell'accesso è rifiutato, oppure la sua sessione viene eliminata

#### Scenario: nome di un utente con un altro ruolo
- **WHEN** si lancia il comando con il nome di un utente che non è amministratore
- **THEN** il comando si ferma con un errore e l'utente resta come prima

### Requirement: Registrazione degli accessi falliti
Il backend MUST registrare nel log ogni accesso rifiutato, e MUST NOT scrivere nel log password, codici di sessione o il testo inviato dal client.

#### Scenario: accesso fallito
- **WHEN** un accesso è rifiutato per credenziali sbagliate o per troppi tentativi
- **THEN** il log riporta l'evento e il motivo, senza la password né il nome utente digitato

#### Scenario: corpo illeggibile
- **WHEN** arriva a `POST /session` un corpo JSON malformato che contiene una password
- **THEN** la password non compare nel log

### Requirement: Pagina di accesso
Il frontend MUST mostrare in `/admin`, in italiano, il modulo di accesso a chi non ha una sessione valida e l'area amministrativa a chi ce l'ha.

#### Scenario: senza sessione
- **WHEN** si apre `/admin` senza una sessione valida
- **THEN** si vede «Accesso amministratore» con i campi «Nome utente» e «Password» e il pulsante «Entra»

#### Scenario: accesso riuscito
- **WHEN** si inviano credenziali corrette
- **THEN** si vede l'area amministrativa con il nome utente e il pulsante «Esci», anche dopo aver ricaricato la pagina

#### Scenario: credenziali sbagliate
- **WHEN** le credenziali sono sbagliate
- **THEN** un messaggio annunciato dagli screen reader dice che nome utente o password non sono corretti, senza dire quale

#### Scenario: credenziali di chi non è amministratore
- **WHEN** un operatore invia le sue credenziali in `/admin`
- **THEN** la pagina chiude la sessione appena aperta, senza mostrare l'area amministrativa, e dice «Con questo accesso non puoi entrare in questa pagina.». Se non riesce a verificare che la sessione è di un altro ruolo, la chiude senza quel messaggio

#### Scenario: accesso riuscito senza area
- **WHEN** dopo un accesso riuscito il server non risponde alla richiesta dell'area amministrativa
- **THEN** la pagina chiude la sessione appena aperta e dice che il servizio non è disponibile

#### Scenario: chiusura non confermata dopo l'accesso
- **WHEN** la pagina chiude una sessione appena aperta e il server non conferma la chiusura
- **THEN** il messaggio aggiunge che l'accesso potrebbe essere rimasto aperto, e dice di aprire la propria pagina e premere «Esci»

#### Scenario: troppi tentativi
- **WHEN** il nome utente è bloccato
- **THEN** il messaggio dice di riprovare dopo 15 minuti

#### Scenario: servizio non raggiungibile
- **WHEN** l'API non risponde o risponde con un errore interno
- **THEN** la pagina dice che il servizio non è disponibile, e non mostra l'area amministrativa

#### Scenario: uscita
- **WHEN** l'amministratore preme «Esci»
- **THEN** torna il modulo di accesso, anche dopo aver ricaricato la pagina

#### Scenario: uscita non confermata
- **WHEN** l'amministratore preme «Esci», il server non conferma l'uscita, e la sessione risulta ancora aperta o non si può verificare
- **THEN** un messaggio dice che l'uscita non è confermata e di riprovare

#### Scenario: uscita con un errore, ma sessione chiusa nel browser
- **WHEN** l'uscita risponde con un errore e la verifica successiva dice che la sessione non c'è più
- **THEN** torna il modulo di accesso, senza messaggi

#### Scenario: cambio di vista
- **WHEN** l'accesso o l'uscita riescono
- **THEN** il focus passa al titolo della nuova vista, così gli screen reader la annunciano

### Requirement: Endpoint di accesso documentati
`POST /session`, `DELETE /session` e `GET /admin/me` MUST essere descritti nella documentazione Swagger.

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compaiono i tre endpoint, con tutti i loro codici di risposta

### Requirement: Schermate e menu dell'area amministrativa
Ogni schermata dell'area amministrativa MUST avere un suo indirizzo, protetto come `/admin`. Un menu MUST portare da una schermata all'altra, e MUST contenere solo le schermate che esistono.

#### Scenario: menu
- **WHEN** l'amministratore apre `/admin`
- **THEN** vede il calendario e un menu con «Calendario», indicato come pagina corrente, «Prenotazioni», «Guide», «Prezzi e limiti» e «Statistiche»

#### Scenario: cambio di schermata
- **WHEN** l'amministratore sceglie «Guide»
- **THEN** si apre `/admin/guide`, che resta la schermata aperta anche dopo aver ricaricato la pagina

#### Scenario: prezzi e limiti
- **WHEN** l'amministratore sceglie «Prezzi e limiti»
- **THEN** si apre `/admin/prezzi-e-limiti`, che resta la schermata aperta anche dopo aver ricaricato la pagina

#### Scenario: senza sessione
- **WHEN** si apre `/admin/guide` senza una sessione valida
- **THEN** si vede il modulo di accesso, e dopo l'accesso la schermata delle guide

#### Scenario: «Indietro» dopo l'uscita
- **WHEN** l'amministratore preme «Esci», e poi qualcuno torna con «Indietro» a una schermata aperta prima
- **THEN** la pagina non mostra i dati di prima e chiede l'accesso

### Requirement: Modifiche non salvate
Il frontend MUST avvisare l'amministratore che sta per lasciare una schermata o una scheda con modifiche non salvate, e MUST permettergli di restare.

#### Scenario: modifiche non salvate
- **WHEN** l'amministratore ha cambiato un orario del calendario o un dato di una guida senza salvare, e sceglie un'altra voce del menu o ricarica la pagina
- **THEN** il browser chiede conferma, e se l'amministratore resta i valori inseriti sono ancora lì

#### Scenario: uscita
- **WHEN** l'amministratore preme «Esci» con modifiche non salvate
- **THEN** la pagina chiede conferma prima di chiudere la sessione, e se l'amministratore resta i valori inseriti sono ancora lì

#### Scenario: ritorno all'elenco delle guide
- **WHEN** l'amministratore preme «Torna all'elenco» con modifiche non salvate
- **THEN** la pagina chiede conferma prima di perderle

#### Scenario: niente da salvare
- **WHEN** l'amministratore non ha cambiato niente, o ha già salvato
- **THEN** cambia schermata senza avvisi

