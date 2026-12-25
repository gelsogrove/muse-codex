## MODIFIED Requirements

### Requirement: Schermate e menu dell'area amministrativa
Ogni schermata dell'area amministrativa MUST avere un suo indirizzo, protetto come `/admin`. Un menu MUST portare da una schermata all'altra, e MUST contenere solo le schermate che esistono.

#### Scenario: menu
- **WHEN** l'amministratore apre `/admin`
- **THEN** vede il calendario e un menu con «Calendario», indicato come pagina corrente, «Guide» e «Prezzi e limiti»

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
