# local-environment Specification

## Purpose
Avviare in locale database, backend e frontend, senza segreti nel repository.
## Requirements
### Requirement: Avvio con un comando
Il progetto MUST avviare database, backend e frontend con `docker compose up`.

#### Scenario: avvio riuscito
- **WHEN** le variabili richieste sono definite e si esegue `docker compose up`
- **THEN** i servizi `db`, `api` e `web` partono senza errori

#### Scenario: variabile mancante
- **WHEN** manca una variabile richiesta
- **THEN** Compose si ferma e indica quale variabile manca

### Requirement: Nessun segreto nel repository
I file versionati MUST NOT contenere password o stringhe di connessione reali.

#### Scenario: controllo dei file di avvio
- **WHEN** si leggono `docker-compose.yml`, `Dockerfile` e `db/init/`
- **THEN** non contengono password

### Requirement: Guida di avvio
Il progetto MUST descrivere in `docs/setup.md` come avviare e verificare l'applicazione.

#### Scenario: primo avvio da un clone
- **WHEN** una persona segue `docs/setup.md` su un clone nuovo
- **THEN** arriva alla pagina che mostra `ok`

