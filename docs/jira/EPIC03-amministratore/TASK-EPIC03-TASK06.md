# TASK-EPIC03-TASK06: Elenco e creazione delle prenotazioni

**Stato**: Da fare

**Descrizione**: l'amministratore vede le prenotazioni giorno per giorno e può crearne una, per esempio per chi prenota al telefono.

**Sotto-task**
- Mostrare le prenotazioni di un giorno e spostarsi al giorno precedente e al successivo.
- Mostrare il dettaglio del pagamento di una prenotazione: biglietti per tariffa, quota guida se c'è, totale IVA inclusa, data e stato «pagato». Non è una fattura fiscale. Partecipanti, prezzi e totale si salvano già; la data del pagamento no, e va aggiunta.
- Creare una prenotazione con slot, dati del referente e partecipanti per tariffa e, se il gruppo la vuole, guida e lingua della visita.
- Applicare gli stessi controlli di TASK-EPIC02-TASK01 e TASK-EPIC02-TASK03, tranne il limite dei 3 mesi, che vale solo per il visitatore.

**Criteri di accettazione**
- L'elenco mostra solo le prenotazioni del giorno scelto. Come nei disegni, ogni riga ha slot, referente, persone, guida, totale e ingresso: da fare, entrato o cancellata. Senza guida la riga lo dice.
- Il pagamento mostra i prezzi fissati nella prenotazione, non quelli attuali, e la somma delle voci è uguale al totale pagato.
- La tariffa per le persone con disabilità, che rivela un dato sulla salute, la vede solo l'amministratore: non compare nei log, negli indirizzi delle pagine né nel PDF.
- Un doppio clic su «Salva» non crea due prenotazioni.
- Una prenotazione con la guida in uno slot senza guide libere che parlano la lingua della visita viene rifiutata, anche all'amministratore.
- Uno slot in un giorno o orario di chiusura viene rifiutato anche all'amministratore. Lo stesso vale per una prenotazione con la guida quando il limite di visite contemporanee è raggiunto.
- Un gruppo sopra il massimo, o sotto il minimo se prende la guida, richiede una conferma esplicita. La stessa conferma inviata dalla prenotazione del visitatore non ha effetto.
- Un gruppo di 0 persone viene rifiutato, anche con la conferma.
- Il server rifiuta una quantità negativa, decimale o non numerica e una tariffa sconosciuta, anche con la conferma.
- La conferma vale solo se è esplicita: un valore diverso da `true` non conta.
- Una prenotazione in un giorno già passato viene rifiutata.
- Il totale è calcolato dal server con i prezzi attuali.
- L'amministratore può usare tutte le tariffe, compresa quella per le scuole, che i visitatori non vedono.
- La prenotazione creata risulta pagata, ha la guida scelta, se c'è, e un QR code che l'amministratore può scaricare in PDF.
- Senza accesso da amministratore il server rifiuta l'elenco, il pagamento, la creazione e i dati per creare il PDF, che nasce nel browser come quello del visitatore.
