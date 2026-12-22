# TASK-EPIC03-TASK06: Elenco e creazione delle prenotazioni

**Stato**: Da fare

**Descrizione**: l'amministratore vede le prenotazioni giorno per giorno e può crearne una, per esempio per chi prenota al telefono.

**Sotto-task**
- Mostrare le prenotazioni di un giorno e spostarsi al giorno precedente e al successivo.
- Creare una prenotazione con lingua della visita, slot, dati del referente e partecipanti per tariffa.
- Applicare gli stessi controlli di TASK-EPIC02-TASK01 e TASK-EPIC02-TASK03, tranne il limite dei 3 mesi, che vale solo per il visitatore.

**Criteri di accettazione**
- L'elenco mostra solo le prenotazioni del giorno scelto. Come nei disegni, ogni riga ha slot, referente, persone, guida, totale e ingresso: da fare, entrato o cancellata.
- Uno slot senza guide libere che parlano la lingua della visita viene rifiutato, anche all'amministratore.
- Uno slot in un giorno o orario di chiusura, o con il limite di visite contemporanee raggiunto, viene rifiutato anche all'amministratore.
- Un gruppo fuori dai limiti richiede una conferma esplicita. La stessa conferma inviata dalla prenotazione del visitatore non ha effetto.
- Il totale è calcolato dal server con i prezzi attuali.
- La prenotazione creata ha una guida assegnata e un QR code, come quelle dei visitatori.
- Senza accesso da amministratore il server rifiuta sia l'elenco sia la creazione.

**Da decidere prima di iniziare**: come si registra il pagamento di una prenotazione creata dall'amministratore, come il gruppo riceve il QR code, e se la data può essere passata. Vedi «Cose ancora da analizzare» nel [PRD](../../prd/prd.md).
