# TASK-EPIC02-TASK09: Email di conferma con il QR code

**Stato**: Da fare

**Descrizione**: dopo la prenotazione il referente riceve un'email con il PDF del QR code in allegato (TASK-EPIC02-TASK04). La conferma a video e il pulsante per scaricare il PDF restano.

**Sotto-task**
- Mandare l'email all'indirizzo del referente quando la prenotazione è confermata, nella lingua della pagina.
- Allegare il PDF e scrivere nel testo giorno, ora, guida se c'è, codice e «Per modificare o annullare contatti il museo», con telefoni ed email.
- Sostituire nella conferma la frase «non arriverà nessuna email».
- In locale, raccogliere le email in una casella di prova, senza mandarle davvero.

**Criteri di accettazione**
- Una prenotazione confermata manda una sola email, anche se la stessa richiesta arriva due volte.
- Il PDF allegato contiene lo stesso codice della conferma a video.
- Se l'email non parte, la prenotazione resta valida e la conferma a video compare lo stesso.
- L'email non contiene il totale né il dettaglio delle tariffe, che possono rivelare una disabilità.
- L'email ha un solo destinatario: un indirizzo che ne nasconde altri viene rifiutato.
- L'indirizzo del referente e il codice non compaiono nei log.
- Le credenziali del servizio di posta stanno solo in `.env`.

**Da decidere nell'analisi**
- Il servizio di posta e l'indirizzo del mittente: li deve dare il museo.
- Come impedire che qualcuno usi la pagina per mandare email a indirizzi di altri.
- Cosa fare quando l'email non parte: riprovare, o dirlo al visitatore.
- Se mandare un'email anche quando l'amministratore crea, modifica o cancella una prenotazione (TASK-EPIC03-TASK06 e TASK-EPIC03-TASK04).
