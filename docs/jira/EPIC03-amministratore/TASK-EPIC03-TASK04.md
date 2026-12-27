# TASK-EPIC03-TASK04: Modifica e cancellazione delle prenotazioni

**Stato**: In corso

**Descrizione**: l'amministratore modifica o cancella una prenotazione. Vede il totale precedente, quello nuovo e la differenza.

Si fa in due pull request:
1. In corso: la cancellazione.
2. Da fare: la modifica.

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
- Una visita già cominciata non si può cancellare.
- Dopo una modifica, per esempio della guida, lo stesso QR code resta valido.
- Il nuovo totale usa i prezzi fissati nella prenotazione, non quelli attuali.
- La modifica mostra il totale precedente, quello nuovo e la differenza, senza registrare rimborsi né incassi.
- Senza accesso da amministratore il server rifiuta la modifica e la cancellazione.

**Deciso**
- La prenotazione cancellata resta nell'elenco del suo giorno, in fondo e in grigio, con la scritta «Cancellata». Non conta tra le persone attese né nei posti, e non si ripristina: se serve, se ne crea una nuova.
- «Cancella prenotazione» sta nel dettaglio della prenotazione, e chiede conferma.
- Modificando, l'amministratore può cambiare la guida, aggiungerla a chi non l'aveva o toglierla. Il totale usa la quota guida fissata quando la prenotazione è stata fatta.
- Correggere solo il nome, l'email o il telefono del referente si può sempre, anche se nel frattempo lo slot è diventato pieno o la guida non è più disponibile.
- Una visita passata si può spostare a un giorno futuro, per esempio per un gruppo che non è venuto.
- Se due amministratori modificano insieme la stessa prenotazione, vale l'ultimo salvataggio.
- Quando l'amministratore modifica o cancella non parte nessuna email: è il museo ad avvisare il gruppo.
