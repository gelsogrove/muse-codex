# local-environment Specification

## Purpose
Avviare in locale database, backend e frontend, senza segreti nel repository.
## Requirements
### Requirement: Avvio con un comando
Il progetto MUST avviare database, backend e frontend con `docker compose up`.

#### Scenario: avvio riuscito
- **WHEN** le variabili richieste sono definite e si esegue `docker compose up`
- **THEN** i servizi `db`, `mail`, `api` e `web` partono senza errori

#### Scenario: variabile mancante
- **WHEN** manca una variabile richiesta
- **THEN** Compose si ferma e indica quale variabile manca

### Requirement: Nessun segreto nel repository
I file versionati MUST NOT contenere password o stringhe di connessione reali.

#### Scenario: controllo dei file di avvio
- **WHEN** si leggono `docker-compose.yml` e `Dockerfile`
- **THEN** non contengono password

### Requirement: Guida di avvio
Il progetto MUST descrivere in `README.md` come avviare e verificare l'applicazione.

#### Scenario: primo avvio da un clone
- **WHEN** una persona segue il `README.md` su un clone nuovo
- **THEN** arriva alla pagina che mostra `ok`

### Requirement: Schema del database aggiornato all'avvio
L'API MUST applicare le migrazioni mancanti prima di accettare richieste, ognuna una volta sola e in ordine.

#### Scenario: database vuoto
- **WHEN** l'API parte con un database vuoto
- **THEN** crea tutte le tabelle e poi risponde alle richieste

#### Scenario: database già aggiornato
- **WHEN** l'API riparte e non ci sono migrazioni nuove
- **THEN** lo schema e i dati restano come sono

#### Scenario: migrazione che fallisce
- **WHEN** una migrazione va in errore
- **THEN** le sue modifiche sono annullate e l'API non parte

### Requirement: Ambiente separato per i test end-to-end
`npm run test:e2e` MUST usare un ambiente proprio, con un database ricreato da zero a ogni lancio, e MUST NOT toccare i dati di sviluppo.

#### Scenario: ambiente di sviluppo acceso
- **WHEN** si lanciano i test end-to-end mentre l'ambiente di sviluppo è acceso
- **THEN** i test passano e i dati di sviluppo restano come sono

#### Scenario: due lanci di seguito
- **WHEN** si lanciano i test end-to-end due volte di seguito
- **THEN** il secondo lancio parte da un database senza i dati del primo

