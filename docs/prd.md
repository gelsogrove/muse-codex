# PRD: prenotazione delle visite guidate del Museo del Codex di Rossano

Il Museo del Codex di Rossano (Corigliano-Rossano) vuole un'applicazione web responsive, utilizzabile da smartphone, tablet e desktop, con cui i gruppi prenotano visite guidate scegliendo uno slot, cioè una data e una fascia oraria, dal calendario delle disponibilità.

Il visitatore sceglie la lingua tra italiano, inglese, spagnolo, francese e tedesco. Consulta il calendario, sceglie lo slot e vede il costo della visita. Indica il numero di partecipanti e inserisce i dati del referente. Conferma la prenotazione con un pagamento: nella prima versione è simulato. Il sistema gli assegna una guida libera e gli mostra a video un riepilogo con un QR code univoco e il nome della guida. Non serve un account e non arriva nessuna email. Il QR code è il suo documento per entrare alla visita.

All'ingresso l'amministratore scansiona il QR code dal telefono e verifica la prenotazione. Il sistema registra l'ingresso del gruppo, e lo stesso QR code non può essere usato due volte per entrare.

L'amministratore lavora in un'area riservata, in italiano. Gestisce le prenotazioni, le guide turistiche e la loro disponibilità. Configura date e fasce orarie, e il numero massimo di partecipanti per gruppo. Per ogni gruppo vede la guida assegnata.

Il sistema rispetta alcune regole che nessuno può aggirare. Non accetta prenotazioni su uno slot senza disponibilità, né gruppi più grandi della capienza massima. Ogni gruppo ha una guida, e una guida non può essere assegnata a due gruppi nello stesso orario. La disponibilità si aggiorna nel momento in cui una prenotazione viene confermata.

Il pagamento, nella prima versione, è simulato: nessuna transazione reale, ma lo stato del pagamento viene registrato nella prenotazione. La versione ufficiale collegherà un sistema di pagamento reale, e l'applicazione va costruita in modo che questo sia possibile senza riscrivere la prenotazione.

## Indice

- [Utenti](prd/utenti.md): cosa fanno il visitatore e l'amministratore.
- [Obiettivi e non obiettivi](prd/obiettivi.md): cosa include la prima versione e cosa resta fuori.
- [Concetti](prd/modello.md): slot, guida, disponibilità, prenotazione, pagamento e QR code.
- [Flussi](prd/flussi.md): come si prenota, come si entra e come l'amministratore gestisce il sistema.
- [Regole del sistema](prd/requisiti.md): i limiti e i comportamenti da rispettare.
