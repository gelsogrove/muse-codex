# health-check Specification

## Purpose
Dire se il backend riesce a raggiungere il database.
## Requirements
### Requirement: Stato del sistema
Il backend MUST esporre `GET /health` e rispondere in base alla raggiungibilità del database.

#### Scenario: database raggiungibile
- **WHEN** arriva `GET /health` e il database risponde
- **THEN** la risposta è 200 con corpo `{ "status": "ok" }`

#### Scenario: database non raggiungibile
- **WHEN** arriva `GET /health` e il database non risponde entro il tempo limite
- **THEN** la risposta è 503 con corpo `{ "status": "unavailable" }`, senza dettagli interni

### Requirement: Endpoint documentato
L'endpoint `GET /health` MUST essere descritto nella documentazione Swagger.

#### Scenario: consultazione della documentazione
- **WHEN** si apre `/api-docs`
- **THEN** compare `GET /health` con le risposte 200 e 503

