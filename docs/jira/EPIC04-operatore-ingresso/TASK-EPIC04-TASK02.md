# TASK-EPIC04-TASK02: Verifica dell'ingresso dal telefono

**Stato**: In corso

**Descrizione**: all'ingresso l'operatore scansiona il QR code, o inserisce il codice a mano, e il sistema dice se il gruppo può entrare. L'operatore registra l'ingresso.

**Sotto-task**
- Verificare il QR code: esistenza, stato, data e slot.
- Registrare l'ingresso e impedire un secondo ingresso con lo stesso codice.
- Indicare il motivo quando l'ingresso è negato: codice già usato, prenotazione di un altro giorno o di un altro orario, cancellata o non riconosciuta.
- Rendere l'interfaccia utilizzabile dal telefono del browser.
- Aggiungere la colonna «Ingresso» all'elenco delle prenotazioni dell'amministratore (TASK-EPIC03-TASK06): da fare o entrato.

**Criteri di accettazione**
- Lo stesso QR code, scansionato due volte, consente un solo ingresso, anche se le due scansioni arrivano insieme.
- Il codice scritto a mano vale anche in minuscolo o senza trattini; O vale come 0, I e L come 1.
- Solo un operatore autenticato può verificare un codice.
- Il codice, che vale come un biglietto, non compare nei log né negli indirizzi delle pagine.
- Un codice di un altro giorno viene rifiutato con il motivo "prenotazione di un altro giorno".
- Un gruppo delle 10:00 entra alle 9:30, ma non alle 9:29.
- Un codice delle 15:00 presentato alle 10:00 dello stesso giorno viene rifiutato con il motivo "prenotazione di un altro orario". Lo stesso vale per una visita già terminata.
- Un codice di una prenotazione cancellata viene rifiutato con il motivo corrispondente.
- L'interfaccia dell'operatore è in italiano.
- L'interfaccia dell'operatore funziona su uno schermo da telefono senza scorrimento orizzontale.

**Deciso nell'analisi**
- Si fa in due pull request: prima la verifica e la registrazione per l'operatore, poi la colonna «Ingresso» nell'elenco dell'amministratore.
- La verifica e la registrazione sono due passi: l'operatore vede prima se il gruppo può entrare, poi preme «Registra ingresso».
- Dopo molti codici sbagliati l'operatore non deve aspettare: indovinare un codice è praticamente impossibile, e un blocco fermerebbe la fila per un errore di battitura.
- Per una prenotazione di un altro giorno o di un altro orario, l'operatore legge anche il giorno e l'ora giusti.
- L'operatore non vede quanti biglietti sono ridotti o gratuiti, né quanti gruppi sono entrati oggi: nel disegno ci sono, nei requisiti no.
- Un ingresso registrato non si annulla.
- L'amministratore può ancora cancellare o spostare la prenotazione di un gruppo già entrato.
