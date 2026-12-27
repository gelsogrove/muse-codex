# TASK-EPIC02-TASK04: QR code e riepilogo

**Stato**: Fatto

**Descrizione**: dopo la prenotazione il visitatore vede a video un riepilogo con un QR code univoco e, se ha scelto una guida, il suo nome. L'email con il PDF è in TASK-EPIC02-TASK09.

Il server dà a ogni prenotazione un codice casuale, che si può anche scrivere a mano, per esempio `7K3M-9QXT-2BFW`. Il QR code contiene solo quel codice. Il PDF si crea nel browser, nella lingua della pagina; per l'email (TASK-EPIC02-TASK09) lo crea il server, con lo stesso codice.

**Sotto-task**
- Generare un QR code univoco per prenotazione.
- Mostrare il riepilogo con il codice, lo slot, il totale e, se c'è, il nome della guida.
- Permettere di scaricare il QR code in PDF dal riepilogo.
- Ricordare di scaricare il QR code, al posto della frase che invitava ad annotare giorno e ora.
- Scrivere i contatti del museo nel PDF, per modificare o annullare, e non più nella pagina.

**Criteri di accettazione**
- Due prenotazioni non hanno mai lo stesso QR code.
- Il codice è casuale: da un codice non si può ricavare quello di un'altra prenotazione.
- Il PDF contiene museo con i suoi contatti, giorno, ora, persone, guida se c'è, QR code e codice. Non contiene nome, email e telefono del referente, né il dettaglio delle tariffe, né il totale, che può rivelare una disabilità.
- Un lettore di QR code legge dal QR a video e da quello nel PDF lo stesso codice scritto sotto.
- La stessa richiesta inviata due volte restituisce lo stesso codice.
- Il riepilogo mostra codice, data, orario, totale e, se c'è, il nome della guida.
- Dal riepilogo il visitatore può scaricare il QR code in PDF.
- Il riepilogo ricorda di scaricare il QR code. I telefoni e l'email del museo sono nel PDF, non nella pagina. Unica eccezione: se la prenotazione risultava già fatta e le modifiche successive non sono comprese, la pagina li mostra.
