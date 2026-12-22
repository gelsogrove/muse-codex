# TASK-EPIC04-TASK02: Verifica dell'ingresso dal telefono

**Stato**: Da fare

**Descrizione**: all'ingresso l'operatore scansiona il QR code, o inserisce il codice a mano, e il sistema dice se il gruppo può entrare. L'operatore registra l'ingresso.

**Sotto-task**
- Verificare il QR code: esistenza, stato, data e slot.
- Registrare l'ingresso e impedire un secondo ingresso con lo stesso codice.
- Indicare il motivo quando l'ingresso è negato: codice già usato, prenotazione di un altro giorno o di un altro orario, cancellata o non riconosciuta.
- Rendere l'interfaccia utilizzabile dal telefono del browser.

**Criteri di accettazione**
- Lo stesso QR code, scansionato due volte, consente un solo ingresso.
- Un codice di un altro giorno viene rifiutato con il motivo "prenotazione di un altro giorno".
- Un codice delle 15:00 presentato alle 10:00 dello stesso giorno viene rifiutato con il motivo "prenotazione di un altro orario". Lo stesso vale per una visita già terminata.
- Un codice di una prenotazione cancellata viene rifiutato con il motivo corrispondente.
- L'interfaccia dell'operatore è in italiano.
- L'interfaccia dell'operatore funziona su uno schermo da telefono senza scorrimento orizzontale.

**Da decidere prima di iniziare**: con quanto anticipo un gruppo può entrare. Vedi «Cose ancora da analizzare» nel [PRD](../../prd/prd.md).
