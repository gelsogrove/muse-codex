# TASK-EPIC02-TASK03: Prenotazione di uno slot

**Stato**: In corso

**Descrizione**: il visitatore sceglie la lingua della visita e uno slot, indica i partecipanti per tariffa, inserisce i dati del referente e completa il pagamento simulato. Il sistema assegna una guida libera che parla la lingua della visita.

Si fa in cinque pull request. La schermata per prenotare è l'ultima: così nessuno prenota prima che calendario e guide siano protetti.
1. Il visitatore vede le visite possibili nella lingua scelta.
2. Il server accetta la prenotazione, sceglie la guida e registra il pagamento simulato.
3. Il calendario rifiuta le modifiche che lascerebbero fuori una prenotazione.
4. Le guide: riassegnazione delle visite, o rifiuto se non c'è alternativa.
5. Le schermate della prenotazione.

**Sotto-task**
- Mostrare nel calendario solo gli slot prenotabili nella lingua della visita scelta, da oggi fino a 3 mesi.
- Raccogliere lingua della visita, nome, email, telefono e partecipanti per tariffa. Per ora senza la casella della privacy, che nel disegno c'è.
- Validare nel backend i partecipanti per tariffa: solo numeri interi da 0 in su e solo tariffe conosciute.
- Applicare i limiti dei partecipanti con il controllo di TASK-EPIC02-TASK01, senza possibilità di conferma.
- Calcolare prezzi e totale sul server con il calcolo di TASK-EPIC02-TASK02, senza accettarli dal client.
- Usare i prezzi e i limiti salvati dall'amministratore (TASK-EPIC03-TASK05).
- Salvare nella prenotazione i partecipanti e i prezzi unitari di ogni tariffa.
- Eseguire il pagamento simulato e registrarne lo stato nella prenotazione.
- Assegnare automaticamente una guida libera nello slot, che parla la lingua della visita.
- Gestire lo slot esaurito nel frattempo.
- Riassegnare le prenotazioni future quando una guida (TASK-EPIC03-TASK03) viene disattivata, o perde una lingua o un orario, o ha un'assenza nuova. Rifiutare la modifica se per uno slot non c'è alternativa. Nella scheda della guida c'è la nota del disegno: «Disattivando una guida con prenotazioni future, il sistema le riassegna. Se per un orario non c’è un’altra guida, la disattivazione è rifiutata.»
- Rifiutare le modifiche al calendario (TASK-EPIC03-TASK02) che lascerebbero fuori una prenotazione, con la nota del disegno «Un giorno che ha prenotazioni non si può chiudere.».

**Criteri di accettazione**
- Uno slot senza guide libere che parlano la lingua scelta, o con il limite di visite contemporanee raggiunto, non è prenotabile.
- Senza un limite di visite contemporanee impostato contano solo le guide libere.
- Una prenotazione nuova usa i prezzi e i limiti salvati in quel momento dall'amministratore. Se il totale è cambiato rispetto a quello mostrato, il visitatore vede quello nuovo e deve confermare di nuovo.
- Se l'amministratore abbassa il limite di visite contemporanee, le prenotazioni già fatte restano.
- Una data passata, una visita già cominciata, o una data oltre 3 mesi da oggi, non è prenotabile.
- Uno slot in un giorno chiuso, o a un'ora che non è un inizio, non è prenotabile.
- Un giorno che ha prenotazioni future e non cancellate non si può chiudere.
- Un cambio di orari o di chiusure che lascerebbe fuori una prenotazione futura e non cancellata viene rifiutato, e il messaggio elenca i giorni interessati.
- Una prenotazione e una chiusura dello stesso giorno che arrivano insieme non passano entrambe.
- Se un amministratore salva gli orari mentre un altro apre o chiude un giorno, nessuna delle due modifiche va persa.
- Il visitatore sceglie la lingua della visita tra le cinque disponibili, anche diversa da quella dell'interfaccia.
- Con dati validi, la prenotazione viene salvata come confermata con una guida assegnata.
- Il server rifiuta una quantità negativa, decimale o non numerica, una tariffa sconosciuta e una lingua della visita fuori dalle cinque.
- Il server rifiuta un gruppo fuori dai limiti, anche se la richiesta contiene una conferma.
- Il server rifiuta un gruppo di 0 persone.
- Un prezzo o un totale inviato dal client non cambia il totale della prenotazione.
- Il prezzo salvato nella prenotazione non cambia quando il prezzo viene modificato dopo.
- La tariffa per le persone con disabilità non compare nei log, negli indirizzi delle pagine né nel QR code.
- La guida assegnata è attiva, parla la lingua della visita, è disponibile nello slot e non è assente quel giorno.
- Una guida disattivata non viene assegnata a nuove prenotazioni.
- Disattivando una guida con prenotazioni future e non cancellate, queste vengono riassegnate ad altre guide libere nello stesso slot, che parlano la lingua della visita. Lo stesso vale se le si toglie una lingua o un orario, o si aggiunge un'assenza.
- Se per uno slot non c'è alternativa, la modifica della guida viene rifiutata e il messaggio elenca gli slot interessati.
- Una prenotazione e la disattivazione della sua guida che arrivano insieme non passano entrambe.
- Se lo slot si esaurisce tra la scelta e la conferma, la prenotazione non viene accettata e il visitatore vede gli altri slot.
- Il pagamento simulato registra lo stato "pagato" nella prenotazione.
