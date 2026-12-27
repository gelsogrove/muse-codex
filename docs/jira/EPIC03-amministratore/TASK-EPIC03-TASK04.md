# TASK-EPIC03-TASK04: Modifica e cancellazione delle prenotazioni

**Stato**: Da fare

**Descrizione**: l'amministratore modifica o cancella una prenotazione. Vede il totale precedente, quello nuovo e la differenza.

**Sotto-task**
- Modificare data, orario, guida, dati del referente e partecipanti.
- Mostrare il totale precedente, quello nuovo e la differenza prima di salvare.
- Cancellare una prenotazione e liberare la guida, se c'è, e lo slot.
- Applicare gli stessi controlli di TASK-EPIC02-TASK01 e TASK-EPIC02-TASK03 alla modifica, tranne il limite dei 3 mesi, che vale solo per il visitatore.

**Criteri di accettazione**
- Una modifica che porta il gruppo sopra il massimo attuale, o sotto il minimo se ha la guida, richiede conferma esplicita.
- Un gruppo di 0 persone viene rifiutato, anche con la conferma.
- Il server rifiuta una quantità negativa, decimale o non numerica e una tariffa sconosciuta, anche con la conferma.
- La conferma vale solo se è esplicita: un valore diverso da `true` non conta.
- Una prenotazione non si può spostare in un giorno già passato.
- Una modifica non può superare la capienza dello slot, nemmeno con la conferma. Il gruppo che si modifica non si conta due volte.
- Cancellando una prenotazione, la guida, se c'è, e i posti nello slot tornano disponibili.
- Dopo una modifica, per esempio della guida, lo stesso QR code resta valido.
- Il nuovo totale usa i prezzi fissati nella prenotazione, non quelli attuali.
- La modifica mostra il totale precedente, quello nuovo e la differenza, senza registrare rimborsi né incassi.
- Senza accesso da amministratore il server rifiuta la modifica e la cancellazione.

**Da decidere nell'analisi**
- Come si vedono nell'elenco le prenotazioni cancellate.
- L'amministratore può aggiungere la guida a una prenotazione che non ce l'ha, o toglierla? Se sì, come cambia il totale?
