# TASK-EPIC02-TASK08: Capienza per slot

**Stato**: Fatto

**Descrizione**: il museo ha un numero massimo di persone che possono entrare nello stesso slot. Quando uno slot è pieno, chi arriva dopo non lo vede più, con o senza guida.

Prima di questo task spariva solo la guida già presa: lo slot restava sempre prenotabile senza guida, senza un tetto di persone (TASK-EPIC02-TASK07).

**Sotto-task**
- Aggiungere la capienza per slot a «Prezzi e limiti» (TASK-EPIC03-TASK05), modificabile dall'amministratore.
- Contare le persone delle prenotazioni confermate di ogni slot, con e senza guida.
- Non mostrare al visitatore gli slot pieni.
- Rifiutare una prenotazione che supera i posti rimasti, anche quando due arrivano insieme.

**Criteri di accettazione**
- Uno slot che ha raggiunto la capienza non compare nella pagina dei visitatori.
- Nel conto entrano tutte le persone, anche quelle con una tariffa gratuita.
- Contano solo le prenotazioni confermate: cancellandone una, i suoi posti tornano liberi. La cancellazione è arrivata con TASK-EPIC03-TASK04, che lo prova con un test end-to-end.
- Due prenotazioni che arrivano insieme non superano la capienza.
- Se i posti finiscono tra la scelta e la conferma, la prenotazione non viene accettata e il visitatore sceglie un altro slot senza perdere partecipanti e dati.
- Se l'amministratore abbassa la capienza, le prenotazioni già fatte restano.
- Solo l'amministratore può cambiare la capienza, e il controllo dei posti lo fa il server.
- La stessa richiesta inviata due volte restituisce la prenotazione già fatta, anche se nel frattempo lo slot si è riempito.

La capienza non ferma chi riempie gli slot di prenotazioni finte: resta necessario il limite nel proxy, annotato in `.claude/todo.md`.

**Deciso**
- Si parte da 50 persone per slot, un numero provvisorio da confermare con il museo. L'amministratore può metterne da 1 a 999, anche meno del massimo per gruppo, ma non può togliere la capienza.
- Il visitatore legge «Restano 3 posti» accanto allo slot solo quando i posti sono meno del massimo per gruppo. Se il gruppo non ci sta, la pagina glielo dice mentre indica le persone.
- L'amministratore vede i posti accanto a ogni slot. Quelli pieni sono segnati «completo» e non si possono scegliere.
- Nessuno supera la capienza, nemmeno l'amministratore con la conferma.
