## ADDED Requirements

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
