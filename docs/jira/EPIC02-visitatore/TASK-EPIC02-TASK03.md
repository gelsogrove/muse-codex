# TASK-EPIC02-TASK03: Prenotazione di uno slot

**Stato**: Fatto

**Descrizione**: il visitatore sceglie uno slot e, se vuole, una guida con la lingua della visita (TASK-EPIC02-TASK07), indica i partecipanti per tariffa, inserisce i dati del referente e completa il pagamento simulato. Il sistema controlla che la guida scelta sia libera.

Fatto in tre pull request:
1. Fatta: il visitatore prenota dal browser, con giorno e orario, guida facoltativa, partecipanti, dati, pagamento simulato e conferma.
2. Fatta: il calendario rifiuta le modifiche che lascerebbero fuori una prenotazione.
3. Fatta: le guide, con la riassegnazione delle visite, o il rifiuto se non c'è alternativa.

**Sotto-task**
- Mostrare nel calendario gli slot prenotabili, da oggi fino a 3 mesi.
- Raccogliere nome, email, telefono e partecipanti per tariffa e, se il visitatore la vuole, guida e lingua della visita. Per ora senza la casella della privacy, che nel disegno c'è.
- Validare nel backend i partecipanti per tariffa: solo numeri interi da 0 in su e solo tariffe conosciute.
- Applicare i limiti dei partecipanti con il controllo di TASK-EPIC02-TASK01, senza possibilità di conferma.
- Calcolare prezzi e totale sul server con il calcolo di TASK-EPIC02-TASK02, senza accettarli dal client.
- Usare i prezzi e i limiti salvati dall'amministratore (TASK-EPIC03-TASK05).
- Salvare nella prenotazione i partecipanti e i prezzi unitari di ogni tariffa.
- Eseguire il pagamento simulato e registrarne lo stato nella prenotazione.
- Controllare che la guida scelta sia libera nello slot e parli la lingua della visita (TASK-EPIC02-TASK07).
- Gestire la guida presa da un altro gruppo, o lo slot non più prenotabile, prima della conferma.
- Riassegnare le prenotazioni future quando una guida (TASK-EPIC03-TASK03) viene disattivata, o perde una lingua o un orario, o ha un'assenza nuova. Rifiutare la modifica se per uno slot non c'è alternativa. Nella scheda della guida c'è la nota del disegno: «Disattivando una guida con prenotazioni future, il sistema le riassegna. Se per un orario non c’è un’altra guida, la disattivazione è rifiutata.»
- Rifiutare le modifiche al calendario (TASK-EPIC03-TASK02) che lascerebbero fuori una prenotazione, con la nota del disegno «Un giorno che ha prenotazioni non si può chiudere.».

**Criteri di accettazione**
- In uno slot senza guide libere, o con il limite di visite contemporanee raggiunto, non si può prenotare una guida: resta prenotabile senza guida, finché ci sono posti (TASK-EPIC02-TASK08).
- Senza un limite di visite contemporanee impostato contano solo le guide libere.
- Una prenotazione nuova usa i prezzi e i limiti salvati in quel momento dall'amministratore. Se il totale è cambiato rispetto a quello mostrato, il visitatore vede quello nuovo e deve confermare di nuovo.
- Se l'amministratore abbassa il limite di visite contemporanee, le prenotazioni già fatte restano.
- Una data passata, una visita già cominciata, o una data oltre 3 mesi da oggi, non è prenotabile.
- Uno slot in un giorno chiuso, o a un'ora che non è un inizio, non è prenotabile.
- Un giorno che ha prenotazioni future e non cancellate non si può chiudere. Contano anche le prenotazioni senza guida.
- Un cambio di orari o di chiusure che lascerebbe fuori una prenotazione futura e non cancellata viene rifiutato, e il messaggio elenca i giorni interessati.
- Una prenotazione e una chiusura dello stesso giorno che arrivano insieme non passano entrambe.
- Se un amministratore salva gli orari mentre un altro apre o chiude un giorno, nessuna delle due modifiche va persa.
- La lingua della visita si sceglie insieme alla guida (TASK-EPIC02-TASK07), anche diversa da quella dell'interfaccia. Non c'è un menu della lingua prima del calendario.
- Accanto al totale la pagina scrive «IVA inclusa»; il totale non cambia.
- Con dati validi, la prenotazione viene salvata come confermata, con la guida scelta se c'è.
- Il server rifiuta una quantità negativa, decimale o non numerica, una tariffa sconosciuta e una lingua della visita fuori dalle cinque.
- Il server rifiuta un gruppo sopra il massimo, o sotto il minimo se prende la guida, anche se la richiesta contiene una conferma.
- Il server rifiuta un gruppo di 0 persone.
- La tariffa scuole non compare nella pagina dei visitatori, e il server la rifiuta se arriva da lì.
- Un prezzo o un totale inviato dal client non cambia il totale della prenotazione.
- Il prezzo salvato nella prenotazione non cambia quando il prezzo viene modificato dopo.
- La tariffa per le persone con disabilità non compare nei log, negli indirizzi delle pagine né nel QR code.
- La guida di una prenotazione è attiva, parla la lingua della visita, è disponibile nello slot e non è assente quel giorno.
- Una guida disattivata non si può scegliere per nuove prenotazioni.
- Disattivando una guida con prenotazioni future e non cancellate, queste vengono riassegnate ad altre guide libere nello stesso slot, che parlano la lingua della visita. Lo stesso vale se le si toglie una lingua o un orario, o si aggiunge un'assenza.
- Se per uno slot non c'è alternativa, la modifica della guida viene rifiutata e il messaggio elenca gli slot interessati.
- Prima di riassegnare, l'amministratore vede quali prenotazioni passano a quale guida e conferma. Se nel frattempo l'elenco è cambiato, lo rivede.
- Una prenotazione e la disattivazione della sua guida che arrivano insieme non passano entrambe.
- Se la guida scelta viene presa tra la scelta e la conferma, la prenotazione non viene accettata e il visitatore può sceglierne un'altra o continuare senza guida.
- Il pagamento simulato registra lo stato "pagato" nella prenotazione.
