# status-page Specification

## Purpose
Mostrare in una pagina web se il sistema funziona.
## Requirements
### Requirement: Pagina di stato
Il frontend MUST avere una pagina, all'indirizzo `/stato`, che chiama `/health` e mostra il risultato.

#### Scenario: attesa della risposta
- **WHEN** la pagina è aperta e la risposta non è ancora arrivata
- **THEN** mostra uno stato di caricamento

#### Scenario: sistema funzionante
- **WHEN** l'API risponde con `status: ok`
- **THEN** la pagina mostra `ok`

#### Scenario: sistema non disponibile
- **WHEN** l'API risponde con un errore o non risponde
- **THEN** la pagina mostra che il sistema non è disponibile

