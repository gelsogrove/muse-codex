# TASK-EPIC03-TASK06: Elenco e creazione delle prenotazioni

**Stato**: Da fare

**Descrizione**: l'amministratore vede le prenotazioni giorno per giorno e può crearne una, per esempio per chi prenota al telefono.

**Sotto-task**
- Mostrare le prenotazioni di un giorno e spostarsi al giorno precedente e al successivo.
- Creare una prenotazione con lingua della visita, slot, dati del referente e partecipanti per tariffa.
- Applicare gli stessi controlli di TASK-EPIC02-TASK01 e TASK-EPIC02-TASK03, tranne il limite dei 3 mesi, che vale solo per il visitatore.

**Criteri di accettazione**
- L'elenco mostra solo le prenotazioni del giorno scelto. Come nei disegni, ogni riga ha slot, referente, persone, guida, totale e ingresso: da fare, entrato o cancellata.
- Uno slot senza guide libere che parlano la lingua della visita viene rifiutato, anche all'amministratore.
- Uno slot in un giorno o orario di chiusura, o con il limite di visite contemporanee raggiunto, viene rifiutato anche all'amministratore.
- Un gruppo fuori dai limiti richiede una conferma esplicita. La stessa conferma inviata dalla prenotazione del visitatore non ha effetto.
- Un gruppo di 0 persone viene rifiutato, anche con la conferma.
- Il server rifiuta una quantità negativa, decimale o non numerica e una tariffa sconosciuta, anche con la conferma.
- La conferma vale solo se è esplicita: un valore diverso da `true` non conta.
- Una prenotazione in un giorno già passato viene rifiutata.
- Il totale è calcolato dal server con i prezzi attuali.
- La prenotazione creata ha una guida assegnata, risulta pagata e ha un QR code che l'amministratore può scaricare in PDF.
- Senza accesso da amministratore il server rifiuta l'elenco, la creazione e lo scaricamento del PDF.
