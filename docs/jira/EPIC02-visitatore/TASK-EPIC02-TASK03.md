# TASK-EPIC02-TASK03: Prenotazione di uno slot

**Stato**: Da fare

**Descrizione**: il visitatore sceglie la lingua della visita e uno slot, indica i partecipanti per tariffa, inserisce i dati del referente e completa il pagamento simulato. Il sistema assegna una guida libera che parla la lingua della visita.

**Sotto-task**
- Mostrare nel calendario solo gli slot prenotabili nella lingua della visita scelta, da oggi fino a 3 mesi.
- Raccogliere lingua della visita, nome, email, telefono e partecipanti per tariffa.
- Validare nel backend i partecipanti per tariffa: solo numeri interi da 0 in su e solo tariffe conosciute.
- Applicare i limiti dei partecipanti con il controllo di TASK-EPIC02-TASK01, senza possibilità di conferma.
- Calcolare prezzi e totale sul server con il calcolo di TASK-EPIC02-TASK02, senza accettarli dal client.
- Salvare nella prenotazione i partecipanti e i prezzi unitari di ogni tariffa.
- Eseguire il pagamento simulato e registrarne lo stato nella prenotazione.
- Assegnare automaticamente una guida libera nello slot, che parla la lingua della visita.
- Gestire lo slot esaurito nel frattempo.

**Criteri di accettazione**
- Uno slot senza guide libere che parlano la lingua scelta, o con il limite di visite contemporanee raggiunto, non è prenotabile.
- Una data passata, o oltre 3 mesi da oggi, non è prenotabile.
- Il visitatore sceglie la lingua della visita tra le cinque disponibili, anche diversa da quella dell'interfaccia.
- Con dati validi, la prenotazione viene salvata come confermata con una guida assegnata.
- Il server rifiuta una quantità negativa, decimale o non numerica, una tariffa sconosciuta e una lingua della visita fuori dalle cinque.
- Il server rifiuta un gruppo fuori dai limiti, anche se la richiesta contiene una conferma.
- Il server rifiuta un gruppo di 0 persone.
- Un prezzo o un totale inviato dal client non cambia il totale della prenotazione.
- Il prezzo salvato nella prenotazione non cambia quando il prezzo viene modificato dopo.
- La tariffa per le persone con disabilità non compare nei log, negli indirizzi delle pagine né nel QR code.
- La guida assegnata parla la lingua della visita.
- Se lo slot si esaurisce tra la scelta e la conferma, la prenotazione non viene accettata e il visitatore vede gli altri slot.
- Il pagamento simulato registra lo stato "pagato" nella prenotazione.
