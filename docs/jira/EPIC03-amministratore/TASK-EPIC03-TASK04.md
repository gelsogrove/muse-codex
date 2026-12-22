# TASK-EPIC03-TASK04: Modifica e cancellazione delle prenotazioni

**Stato**: Da fare

**Descrizione**: l'amministratore modifica o cancella una prenotazione. Vede il totale precedente, quello nuovo e la differenza.

**Sotto-task**
- Modificare data, orario, guida, dati del referente e partecipanti.
- Mostrare il totale precedente, quello nuovo e la differenza prima di salvare.
- Cancellare una prenotazione e liberare guida e slot.
- Applicare gli stessi controlli di TASK-EPIC02-TASK01 e TASK-EPIC02-TASK03 alla modifica, tranne il periodo prenotabile: da oggi a 3 mesi vale solo per il visitatore.

**Criteri di accettazione**
- Una modifica che porta il gruppo fuori dai limiti richiede conferma esplicita.
- Cancellando una prenotazione, la guida e lo slot tornano disponibili.
- Il nuovo totale usa i prezzi fissati nella prenotazione, non quelli attuali.
- La modifica mostra il totale precedente, quello nuovo e la differenza, senza registrare rimborsi né incassi.

**Da decidere prima di iniziare**: quali limiti di partecipanti valgono nella modifica. Vedi «Cose ancora da analizzare» nel [PRD](../../prd/prd.md).
