# TASK-EPIC02-TASK04: QR code e riepilogo

**Stato**: Da fare

**Descrizione**: dopo la prenotazione il visitatore vede a video un riepilogo con un QR code univoco e, se ha scelto una guida, il suo nome. Non arriva nessuna email.

La conferma di oggi (TASK-EPIC02-TASK03) mostra già giorno, ora, guida, persone, totale e contatti del museo. Mancano il codice, il QR code e il PDF.

**Sotto-task**
- Generare un QR code univoco per prenotazione.
- Mostrare il riepilogo con il codice, lo slot, il totale e, se c'è, il nome della guida.
- Permettere di scaricare il QR code in PDF dal riepilogo.
- Ricordare di scaricare il QR code, perché non arriva nessuna email, al posto della frase di oggi che invita ad annotare giorno e ora. Mostrare i contatti del museo.
- Non inviare nessuna email.

**Criteri di accettazione**
- Due prenotazioni non hanno mai lo stesso QR code.
- Il codice è casuale: da un codice non si può ricavare quello di un'altra prenotazione.
- Il PDF non contiene email, telefono né il dettaglio delle tariffe.
- Il riepilogo mostra codice, data, orario, totale e, se c'è, il nome della guida.
- Dal riepilogo il visitatore può scaricare il QR code in PDF.
- Il riepilogo ricorda di scaricare il QR code e mostra telefoni ed email del museo.
- Nessuna email viene inviata in nessun passaggio della prenotazione.
