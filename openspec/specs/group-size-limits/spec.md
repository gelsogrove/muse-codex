# group-size-limits Specification

## Purpose
Accettare o rifiutare un gruppo in base al numero di partecipanti. Vale per ogni prenotazione nuova e per ogni modifica che cambia la visita: il massimo per tutti, il minimo configurato solo per chi prende la guida, perché senza guida chi prenota usa 1 come minimo. Con la conferma dell'amministratore si superano tutti e due.
## Requirements
### Requirement: Limiti dei partecipanti
Senza la conferma dell'amministratore, la regola di dominio MUST accettare un gruppo solo se il numero di partecipanti è compreso tra il minimo e il massimo ricevuti, estremi inclusi. Altrimenti MUST restituire il codice `GROUP_SIZE_OUT_OF_LIMITS`. I limiti iniziali MUST essere 1 e 16.

#### Scenario: limiti iniziali
- **WHEN** si controlla un gruppo di 1, di 3 o di 16 persone con i limiti iniziali
- **THEN** il gruppo è accettato

#### Scenario: gruppo troppo grande per i limiti iniziali
- **WHEN** si controlla un gruppo di 17 persone con i limiti iniziali, senza conferma
- **THEN** il risultato è `GROUP_SIZE_OUT_OF_LIMITS`

#### Scenario: gruppo sugli estremi
- **WHEN** si controlla un gruppo di 4 o di 16 persone con minimo 4 e massimo 16
- **THEN** il gruppo è accettato

#### Scenario: gruppo fuori dai limiti
- **WHEN** si controlla un gruppo di 3 o di 17 persone con minimo 4 e massimo 16, senza conferma
- **THEN** il risultato è `GROUP_SIZE_OUT_OF_LIMITS`

#### Scenario: numero di persone non valido
- **WHEN** si controlla un gruppo in cui la somma delle persone non è un numero, senza conferma
- **THEN** il risultato è `GROUP_SIZE_OUT_OF_LIMITS`

#### Scenario: limiti diversi da quelli iniziali
- **WHEN** si controlla un gruppo di 4 persone con minimo 5 e massimo 10
- **THEN** il risultato è `GROUP_SIZE_OUT_OF_LIMITS`

### Requirement: Persone che contano
La regola MUST contare le persone di tutte le tariffe, comprese quelle gratuite.

#### Scenario: gruppo con tariffe gratuite
- **WHEN** si controlla un gruppo con 2 interi, 1 bambino sotto i 7 anni e 1 persona con disabilità, con minimo 4 e massimo 16
- **THEN** il gruppo conta 4 persone ed è accettato

### Requirement: Conferma dell'amministratore
Con la conferma esplicita dell'amministratore la regola MUST accettare anche un gruppo fuori dai limiti. Il gruppo di 0 persone non è un caso a parte di questa regola: lo rifiuta chi riceve l'input.

#### Scenario: gruppo fuori dai limiti confermato
- **WHEN** si controlla un gruppo di 3 o di 17 persone con minimo 4 e massimo 16 e la conferma dell'amministratore
- **THEN** il gruppo è accettato

