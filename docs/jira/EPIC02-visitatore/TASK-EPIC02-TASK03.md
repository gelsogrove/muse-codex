# TASK-EPIC02-TASK03: Prenotazione di uno slot

**Stato**: Da fare

**Descrizione**: il visitatore sceglie uno slot, indica i partecipanti per tariffa, inserisce i dati del referente e completa il pagamento simulato. Il sistema assegna una guida libera che parla la lingua della visita.

**Sotto-task**
- Mostrare nel calendario solo gli slot prenotabili.
- Raccogliere nome, email, telefono e partecipanti per tariffa.
- Eseguire il pagamento simulato e registrarne lo stato nella prenotazione.
- Assegnare automaticamente una guida libera nello slot, che parla la lingua della visita.
- Gestire lo slot esaurito nel frattempo.

**Criteri di accettazione**
- Uno slot senza guide libere o con il limite di visite contemporanee raggiunto non è prenotabile.
- Con dati validi, la prenotazione viene salvata come confermata con una guida assegnata.
- La guida assegnata parla la lingua della visita.
- Se lo slot si esaurisce tra la scelta e la conferma, la prenotazione non viene accettata e il visitatore vede gli altri slot.
- Il pagamento simulato registra lo stato "pagato" nella prenotazione.
