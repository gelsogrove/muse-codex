# operator-access Specification

## Purpose
Far entrare nella pagina dell'ingresso solo un operatore, dal telefono, e riservare a lui la zona del server dove stanno la verifica e la registrazione degli ingressi (`entrance-check`). Accesso, sessione, limite dei tentativi e uscita sono quelli di `admin-access`, uguali per i due ruoli.
## Requirements
### Requirement: Zona dell'operatore protetta
Il backend MUST rifiutare ogni richiesta sotto `/operator` che non porta una sessione valida di un operatore, prima di eseguire qualunque altra cosa, anche per un percorso che non esiste. Ogni risposta sotto `/operator` MUST avere `Cache-Control: no-store`.

#### Scenario: nessuna sessione
- **WHEN** arriva `GET /operator/me` senza cookie di sessione
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED`

#### Scenario: percorso che non esiste
- **WHEN** arriva una richiesta senza sessione a un percorso qualunque sotto `/operator`, con qualunque metodo
- **THEN** la risposta è 401, come per un percorso esistente

#### Scenario: sessione inventata o scaduta
- **WHEN** il cookie contiene un valore sconosciuto o una sessione scaduta
- **THEN** la risposta è 401 con codice `UNAUTHENTICATED`

#### Scenario: amministratore
- **WHEN** la sessione è valida ma è di un amministratore
- **THEN** la risposta è 403 con codice `FORBIDDEN`

#### Scenario: operatore
- **WHEN** arriva `GET /operator/me` con la sessione di un operatore
- **THEN** la risposta è 200 con il suo nome utente

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compare `GET /operator/me`, con tutti i suoi codici di risposta

### Requirement: Operatore fuori dall'area amministrativa
Il backend MUST rispondere 403 con codice `FORBIDDEN` a ogni richiesta sotto `/admin` che porta la sessione di un operatore.

#### Scenario: endpoint amministrativi
- **WHEN** arriva una richiesta con la sessione di un operatore a uno qualunque degli endpoint `/admin` descritti nella documentazione Swagger
- **THEN** la risposta è 403 con codice `FORBIDDEN` e non cambia niente

### Requirement: Creazione dell'operatore
Un comando sul server MUST creare un operatore con una password casuale, o sostituire la password di uno che esiste. Il repository MUST NOT contenere credenziali predefinite, e il database MUST NOT contenere password in chiaro.

#### Scenario: operatore nuovo
- **WHEN** si lancia il comando con un nome utente nuovo
- **THEN** il comando mostra una sola volta la password generata, che permette di entrare da `/ingresso`, e nel database ne resta solo l'hash

#### Scenario: password persa o telefono perso
- **WHEN** si lancia il comando con il nome di un operatore che esiste
- **THEN** la nuova password sostituisce la precedente, e le sessioni aperte e l'eventuale blocco di quell'operatore si eliminano

#### Scenario: nome di un amministratore
- **WHEN** si lancia il comando con il nome di un utente che è amministratore
- **THEN** il comando si ferma con un errore e l'utente resta come prima

### Requirement: Pagina dell'ingresso
Il frontend MUST mostrare in `/ingresso`, in italiano, il modulo di accesso a chi non ha una sessione valida di operatore, e l'area dell'operatore a chi ce l'ha. La pagina MUST potersi usare su uno schermo largo 375 px senza scorrimento orizzontale.

#### Scenario: senza sessione
- **WHEN** si apre `/ingresso` senza una sessione valida di operatore
- **THEN** si vede la fascia «Museo del Codex · Ingresso» e «Accesso operatore», con i campi «Nome utente» e «Password» e il pulsante «Entra»

#### Scenario: accesso riuscito
- **WHEN** un operatore invia le sue credenziali
- **THEN** vede «Area dell'operatore» con il suo nome utente, il pulsante «Esci» e la scansione del biglietto, anche dopo aver ricaricato la pagina

#### Scenario: credenziali di un amministratore
- **WHEN** un amministratore invia le sue credenziali in `/ingresso`
- **THEN** la pagina chiude la sessione appena aperta, senza mostrare l'area dell'operatore, e dice «Con questo accesso non puoi entrare in questa pagina.». Se non riesce a verificare che la sessione è di un altro ruolo, la chiude senza quel messaggio

#### Scenario: accesso riuscito senza area
- **WHEN** dopo un accesso riuscito il server non risponde alla richiesta dell'area dell'operatore
- **THEN** la pagina chiude la sessione appena aperta e dice che il servizio non è disponibile

#### Scenario: chiusura non confermata
- **WHEN** la pagina chiude una sessione appena aperta e il server non conferma la chiusura
- **THEN** il messaggio aggiunge che l'accesso potrebbe essere rimasto aperto, e dice di aprire la propria pagina e premere «Esci»

#### Scenario: credenziali sbagliate o troppi tentativi
- **WHEN** le credenziali sono sbagliate, oppure il nome utente è bloccato
- **THEN** la pagina mostra gli stessi messaggi della pagina di accesso dell'amministratore

#### Scenario: servizio non raggiungibile
- **WHEN** l'API non risponde o risponde con un errore interno
- **THEN** la pagina dice che il servizio non è disponibile, e non mostra l'area dell'operatore

#### Scenario: uscita
- **WHEN** l'operatore preme «Esci»
- **THEN** torna il modulo di accesso, anche dopo aver ricaricato la pagina

#### Scenario: operatore che apre l'area amministrativa
- **WHEN** un operatore con una sessione aperta apre `/admin`
- **THEN** vede il modulo di accesso dell'amministratore e non l'area amministrativa
