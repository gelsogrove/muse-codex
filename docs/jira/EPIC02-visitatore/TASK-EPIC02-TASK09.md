# TASK-EPIC02-TASK09: Email di conferma con il QR code

**Stato**: Fatto

**Descrizione**: dopo la prenotazione il referente riceve un'email con il PDF del QR code in allegato (TASK-EPIC02-TASK04). La conferma a video e il pulsante per scaricare il PDF restano.

**Sotto-task**
- Mandare l'email all'indirizzo del referente quando la prenotazione è confermata, nella lingua della pagina.
- Allegare il PDF e scrivere nel testo giorno, ora, guida se c'è, codice e «Per modificare o annullare contatti il museo», con telefoni ed email.
- Sostituire nella conferma la frase «non arriverà nessuna email».
- In locale, raccogliere le email in una casella di prova, senza mandarle davvero.

**Criteri di accettazione**
- Una prenotazione confermata manda una sola email, anche se la stessa richiesta arriva due volte.
- L'email è nella lingua della pagina e il PDF allegato è identico a quello che si scarica.
- Se l'email non parte, la prenotazione resta valida e la conferma a video compare lo stesso.
- L'email non contiene il totale né il dettaglio delle tariffe, che possono rivelare una disabilità.
- L'email ha un solo destinatario: un indirizzo che ne nasconde altri viene rifiutato.
- L'indirizzo del referente e il codice non compaiono nei log.
- Le credenziali del servizio di posta non sono nel repository.

**Deciso**
- L'email è di solo testo e non contiene niente di scritto da chi prenota. Parte quando prenota un visitatore e, da TASK-EPIC03-TASK06, anche quando prenota l'amministratore, se scrive l'email del referente.
- Al massimo 5 email in 24 ore allo stesso indirizzo e 200 in tutto. Oltre, la prenotazione vale lo stesso.
- Se l'email non parte il sistema non riprova. La conferma avverte che può non arrivare e invita a scaricare subito il QR code.
- In locale le email arrivano in una casella di prova e non escono mai dal computer.

**Prima di mandare email vere**
- Il museo dà l'indirizzo da cui spedire e i dati del suo servizio di posta. Come si passano all'applicazione è nel [README](../../../README.md).
- Chi gestisce il dominio imposta SPF, DKIM e DMARC, altrimenti le email finiscono nella posta indesiderata.

**Fuori da questo task**
- L'email quando l'amministratore modifica o cancella una prenotazione: gli avvisi automatici sono fuori ambito ([EPIC03](../EPIC03-amministratore/EPIC.md)). È il museo a contattare il visitatore.
