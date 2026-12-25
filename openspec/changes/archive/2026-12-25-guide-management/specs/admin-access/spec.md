## ADDED Requirements

### Requirement: Schermate e menu dell'area amministrativa
Ogni schermata dell'area amministrativa MUST avere un suo indirizzo, protetto come `/admin`. Un menu MUST portare da una schermata all'altra, e MUST contenere solo le schermate che esistono.

#### Scenario: menu
- **WHEN** l'amministratore apre `/admin`
- **THEN** vede il calendario e un menu con «Calendario», indicato come pagina corrente, e «Guide»

#### Scenario: cambio di schermata
- **WHEN** l'amministratore sceglie «Guide»
- **THEN** si apre `/admin/guide`, che resta la schermata aperta anche dopo aver ricaricato la pagina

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
