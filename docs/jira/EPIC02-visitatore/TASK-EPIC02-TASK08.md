# TASK-EPIC02-TASK08: Capienza per slot

**Stato**: Da fare

**Descrizione**: il museo ha un numero massimo di persone che possono entrare nello stesso slot. Quando uno slot è pieno, chi arriva dopo non lo vede più, con o senza guida.

Oggi sparisce solo la guida già presa: lo slot resta sempre prenotabile senza guida, senza un tetto di persone (TASK-EPIC02-TASK07).

**Sotto-task**
- Aggiungere la capienza per slot a «Prezzi e limiti» (TASK-EPIC03-TASK05), modificabile dall'amministratore.
- Contare le persone delle prenotazioni confermate di ogni slot, con e senza guida.
- Non mostrare al visitatore gli slot pieni.
- Rifiutare una prenotazione che supera i posti rimasti, anche quando due arrivano insieme.

**Criteri di accettazione**
- Uno slot che ha raggiunto la capienza non compare nella pagina dei visitatori.
- Nel conto entrano tutte le persone, anche quelle con una tariffa gratuita.
- Cancellando una prenotazione, i suoi posti tornano liberi.
- Due prenotazioni che arrivano insieme non superano la capienza.
- Se i posti finiscono tra la scelta e la conferma, la prenotazione non viene accettata e il visitatore sceglie un altro slot senza perdere partecipanti e dati.
- Se l'amministratore abbassa la capienza, le prenotazioni già fatte restano.
- Solo l'amministratore può cambiare la capienza, e il controllo dei posti lo fa il server.
- La stessa richiesta inviata due volte restituisce la prenotazione già fatta, anche se nel frattempo lo slot si è riempito.

La capienza non ferma chi riempie gli slot di prenotazioni finte: resta necessario il limite nel proxy, annotato in `.claude/todo.md`.

**Da decidere nell'analisi**
- Il valore iniziale: quante persone possono stare nel museo nello stesso slot lo dice il museo.
- Cosa vede un gruppo più numeroso dei posti rimasti in uno slot non ancora pieno, e se la pagina dice quanti posti restano.
- Se l'amministratore può superare la capienza con una conferma.
