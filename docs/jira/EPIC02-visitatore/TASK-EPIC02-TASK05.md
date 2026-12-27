# TASK-EPIC02-TASK05: Interfaccia visitatore responsive e multilingua

**Stato**: In corso

**Descrizione**: l'interfaccia per i visitatori funziona su smartphone, tablet e desktop, in cinque lingue. L'area amministrativa è solo in italiano e si usa da computer.

TASK-EPIC02-TASK04, che ha aggiunto il QR code alla conferma, è fatto. Per chiudere questo task manca una prova: nessun test controlla lo schermo di 375 px, perché i test end-to-end usano un telefono largo 412 px.

**Sotto-task**
- Realizzare il flusso di prenotazione responsive, mobile first.
- Tradurre tutti i testi in italiano, inglese, spagnolo, francese e tedesco.
- Usare la lingua del browser all'apertura, con le sigle in alto (IT, EN, ES, FR, DE) per cambiarla.

**Criteri di accettazione**
- Il flusso di prenotazione si completa su uno schermo di 375 px senza scorrimento orizzontale.
- Ogni schermata ha tutti i testi nelle cinque lingue, senza testi mancanti.
- All'apertura l'interfaccia è nella lingua del browser, se è tra le cinque; altrimenti è in inglese.
- Il visitatore può cambiare la lingua dell'interfaccia in ogni momento, senza perdere i dati inseriti. La lingua della visita è un'altra cosa: si sceglie insieme alla guida (TASK-EPIC02-TASK07).
- L'area amministrativa è in italiano.
